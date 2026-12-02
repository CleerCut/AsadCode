import { yupResolver } from "@hookform/resolvers/yup";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import * as Yup from "yup";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { enqueueSnackbar } from "notistack";
import {
  COMPENSATION_TYPE,
  COLLABORATION_TYPE,
  CAMPAIGN_TYPE,
  CONTRACT_USAGE_RIGHTS_VALUES,
  CONTRACT_EXCLUSIVITY_VALUES,
} from "@/common/constants/campaign.constant";
import { getBrandDisplayNameForContract } from "@/common/utils/brand-display.util";
import { deliverablesToContentFormatString } from "@/common/utils/deliverables-to-content-format.util";
import { getTodayHtmlDateInputValue, toHtmlDateInputValue, isValidHtmlDateInputValue, isHtmlDateInputOnOrAfterToday, isHtmlDateInputAfter } from "@/common/utils/date.utils";
import { resolveCampaignFeeForOffer } from "@/common/utils/campaign.utils";
import {
  normalizeHireExclusivity,
  normalizeHireUsageRights,
} from "@/common/utils/contract-terms.util";
import {
  HIRE_EXCLUSIVITY_CLAUSE_OPTIONS,
  HIRE_USAGE_RIGHTS_OPTIONS,
} from "@/common/constants/options.constant";
import { checkHasPaymentMethod, quoteCommission } from "@/provider/features/collaboration-payment/collaboration-payment.slice";
import {
  CONTRACT_CLAUSE_BODY_MAX,
  CONTRACT_CLAUSE_TITLE_MAX,
  MAX_CONTRACT_CLAUSES,
  MAX_SAVED_CONTRACT_CLAUSES,
} from "@/common/constants/contract-clause.constant";
import { contractClausesFromSource } from "@/common/utils/contract-clause.util";
import {
  deleteSavedClause,
  getSavedClauses,
  saveClause,
} from "@/provider/features/contracts/contracts.slice";
import { formatBillingAmount } from "@/common/utils/billing-history.util";

const toEmptyableNumberInputValue = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return "";
  const num = Number(raw);
  if (!Number.isFinite(num) || num === 0) return "";
  return String(num);
};

const createValidationSchema = (isIndividual) => {
  const baseSchema = {
    startDate: Yup.string()
      .required("Start date is required")
      .test("is-valid-date", "Please select a valid date", function (value) {
        return isValidHtmlDateInputValue(value);
      })
      .test("is-future-date", "Start date cannot be in the past", function (value) {
        return isHtmlDateInputOnOrAfterToday(value);
      }),
    completionDeadline: Yup.string()
      .required("Completion deadline is required")
      .test("is-valid-date", "Please select a valid date", function (value) {
        return isValidHtmlDateInputValue(value);
      })
      .test("is-after-start", "Completion deadline must be after start date", function (value) {
        const { startDate } = this.parent;
        if (!value || !startDate) return false;
        return isHtmlDateInputAfter(value, startDate);
      }),
    contentFormat: Yup.string()
      .required("Content format is required")
      .min(5, "Content format must be at least 5 characters"),
    revisionsLimit: Yup.number()
      .required("Revisions limit is required")
      .min(0, "Revisions limit cannot be negative")
      .max(10, "Revisions limit cannot exceed 10"),
    compensationType: Yup.string()
      .required("Compensation type is required")
      .oneOf(
        [COMPENSATION_TYPE.PAID, COMPENSATION_TYPE.COMMISSION, COMPENSATION_TYPE.GIFTED_PRODUCT],
        "Invalid compensation type"
      ),
    totalCompensation: Yup.mixed().when("compensationType", {
      is: (val) =>
        val === COMPENSATION_TYPE.PAID ||
        val === COMPENSATION_TYPE.COMMISSION ||
        val === COMPENSATION_TYPE.GIFTED_PRODUCT,
      then: (schema) =>
        schema
          .required("Compensation amount is required")
          .test("is-number", "Compensation must be a valid number", function (value) {
            if (value === "" || value === null || value === undefined) return false;
            const num = parseFloat(value);
            return !isNaN(num) && num >= 0;
          }),
      otherwise: (schema) => schema.notRequired(),
    }),
    productPrice: Yup.mixed().when("compensationType", {
      is: COMPENSATION_TYPE.COMMISSION,
      then: (schema) =>
        schema
          .nullable()
          .test("is-number", "Product price must be a valid number", function (value) {
            if (value === "" || value === null || value === undefined) return true;
            const num = parseFloat(value);
            return !isNaN(num) && num >= 0;
          }),
      otherwise: (schema) => schema.notRequired(),
    }),
    customerDiscountPercent: Yup.mixed().nullable(),
    usageRights: Yup.string()
      .transform((value) => normalizeHireUsageRights(value) ?? value)
      .required("Usage rights is required")
      .oneOf([...CONTRACT_USAGE_RIGHTS_VALUES], "Invalid usage rights"),
    exclusivityClause: Yup.string()
      .transform((value) => normalizeHireExclusivity(value) ?? value)
      .required("Exclusivity clause is required")
      .oneOf([...CONTRACT_EXCLUSIVITY_VALUES], "Invalid exclusivity clause"),
    additionalClauses: Yup.array()
      .max(MAX_CONTRACT_CLAUSES, "A contract can include up to 6 additional clauses")
      .of(
        Yup.object({
          title: Yup.string()
            .trim()
            .required("Clause title is required")
            .max(CONTRACT_CLAUSE_TITLE_MAX, "Clause title must be 100 characters or less"),
          body: Yup.string()
            .trim()
            .required("Clause body is required")
            .max(CONTRACT_CLAUSE_BODY_MAX, "Clause body must be 2,000 characters or less"),
        })
      ),
  };

  if (isIndividual) {
    baseSchema.campaignType = Yup.string()
      .required("Campaign type is required")
      .oneOf(
        [
          CAMPAIGN_TYPE.SPONSORED_POST,
          CAMPAIGN_TYPE.UGC,
          CAMPAIGN_TYPE.GIFTED,
          CAMPAIGN_TYPE.AFFILIATE,
        ],
        "Invalid campaign type"
      );
    baseSchema.contentGuidelines = Yup.string()
      .required("Content guidelines/brief is required")
      .min(10, "Content guidelines must be at least 10 characters");
  }

  return Yup.object().shape(baseSchema);
};

export default function useHireCreator({
  creatorData,
  campaignData,
  onSendOffer,
  isLoading,
  showModal: show = false,
}) {
  const dispatch = useDispatch();
  const [showPreview, setShowPreview] = useState(false);

  // Get current payment method status from Redux
  const { data: hasPaymentMethodData, isLoading: isCheckingPaymentMethod } = useSelector(
    (state) => state.collaborationPayment.hasPaymentMethod || {}
  );

  const hasPaymentMethod = hasPaymentMethodData?.hasPaymentMethod || false;
  const canFundCollaborations = hasPaymentMethodData?.canFundCollaborations ?? false;
  const quoteState = useSelector((state) => state.collaborationPayment?.quoteCommission || {});

  const refreshPaymentStatus = useCallback(() => {
    dispatch(checkHasPaymentMethod());
  }, [dispatch]);

  useEffect(() => {
    if (show) {
      refreshPaymentStatus();
    }
  }, [show, refreshPaymentStatus]);

  const isIndividual = campaignData?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;
  const validationSchema = createValidationSchema(isIndividual);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    getValues,
    reset,
    trigger,
    control,
  } = useForm({
    resolver: yupResolver(validationSchema),
    mode: "onChange", // Real-time validation
    reValidateMode: "onChange",
    defaultValues: {
      compensationType: COMPENSATION_TYPE.PAID,
      revisionsLimit: "2",
      usageRights: "no_usage",
      exclusivityClause: "none",
      startDate: "",
      completionDeadline: "",
      contentFormat: "",
      totalCompensation: "",
      productPrice: "",
      customerDiscountPercent: "",
      additionalClauses: [],
      ...(isIndividual ? { campaignType: "", contentGuidelines: "" } : {}),
    },
  });

  const { fields: clauseFields, append, remove, replace } = useFieldArray({
    control,
    name: "additionalClauses",
    keyName: "fieldId",
  });
  const watchedOfferFields = useWatch({
    control,
    name: [
      "compensationType",
      "campaignType",
      "totalCompensation",
      "customerDiscountPercent",
      "revisionsLimit",
      "usageRights",
      "exclusivityClause",
    ],
  });
  const [
    compensationType,
    campaignType,
    totalCompensation,
    customerDiscountPercent,
    revisionsLimit,
    usageRights,
    exclusivityClause,
  ] = Array.isArray(watchedOfferFields) ? watchedOfferFields : [];
  const savedClausesState = useSelector((state) => state.contracts?.getSavedClauses || {});
  const savedClauses = useMemo(() => {
    const rows = Array.isArray(savedClausesState.data) ? savedClausesState.data : [];
    const seen = new Set();
    return rows.filter((clause) => {
      const key = clause?.id || `${clause?.title || ""}::${clause?.body || ""}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [savedClausesState.data]);
  const [savingClauseIndex, setSavingClauseIndex] = useState(null);
  const isLoadingSavedClauses = Boolean(savedClausesState.isLoading);

  useEffect(() => {
    if (!show) return;
    dispatch(getSavedClauses());
  }, [show, dispatch]);

  const isAffiliateOffer =
    (isIndividual
      ? campaignType === CAMPAIGN_TYPE.AFFILIATE
      : campaignData?.campaign_type === CAMPAIGN_TYPE.AFFILIATE) ||
    compensationType === COMPENSATION_TYPE.COMMISSION;

  const isCompensationTypeLocked =
    !isIndividual && campaignData?.campaign_type === CAMPAIGN_TYPE.AFFILIATE;

  const offerCampaignType = (
    isIndividual ? campaignType : campaignData?.campaign_type || ""
  )
    ?.toString?.()
    .toUpperCase();
  const offerCompensationType = (compensationType || "").toUpperCase();
  const compensationAmount = parseFloat(totalCompensation);
  const enteredCents = Number.isFinite(compensationAmount)
    ? Math.round(compensationAmount * 100)
    : 0;
  const showChargeSummary =
    show &&
    offerCompensationType === COMPENSATION_TYPE.PAID &&
    offerCampaignType !== CAMPAIGN_TYPE.GIFTED &&
    offerCampaignType !== CAMPAIGN_TYPE.AFFILIATE &&
    enteredCents > 0;
  const quote = quoteState.data;
  const quoteMatches =
    showChargeSummary &&
    quote &&
    Math.abs(Number(quote.creatorAmountCents) - enteredCents) <= 1;

  useEffect(() => {
    if (!showChargeSummary) return undefined;
    const handle = setTimeout(() => {
      dispatch(
        quoteCommission({
          totalCompensation: compensationAmount,
          compensationType: offerCompensationType,
          ...(offerCampaignType ? { campaignType: offerCampaignType } : {}),
        })
      );
    }, 350);
    return () => clearTimeout(handle);
  }, [showChargeSummary, compensationAmount, offerCompensationType, offerCampaignType, dispatch]);

  const chargeSummary = quoteMatches
    ? {
        loading: false,
        unavailable: false,
        reason: quote.reason,
        creatorLabel: formatBillingAmount(quote.creatorAmountCents, "usd"),
        commissionLabel: formatBillingAmount(quote.commissionCents, "usd"),
        totalLabel: formatBillingAmount(quote.grossAmountCents, "usd"),
      }
    : showChargeSummary
      ? { loading: !quoteState.isError, unavailable: Boolean(quoteState.isError) }
      : null;

  const applySharedOfferDefaults = useCallback(() => {
    const validateOpts = { shouldValidate: true };
    setValue("startDate", getTodayHtmlDateInputValue(), validateOpts);
    setValue("firstDraftDeadline", "", validateOpts);
    setValue(
      "completionDeadline",
      toHtmlDateInputValue(campaignData?.application_deadline),
      validateOpts
    );
    setValue("totalCompensation", resolveCampaignFeeForOffer(campaignData), validateOpts);

    const discount = campaignData?.customer_discount_percent;
    if (discount !== undefined && discount !== null && discount !== "") {
      setValue("customerDiscountPercent", String(discount), validateOpts);
    } else if (!isIndividual) {
      setValue("customerDiscountPercent", "0", validateOpts);
    } else {
      setValue("customerDiscountPercent", "", validateOpts);
    }

    setValue(
      "usageRights",
      normalizeHireUsageRights(campaignData?.usage_rights || campaignData?.usageRights) ||
        "no_usage",
      validateOpts
    );

    setValue(
      "exclusivityClause",
      normalizeHireExclusivity(
        campaignData?.exclusivity_clause || campaignData?.exclusivityClause
      ) || "none",
      validateOpts
    );
  }, [campaignData, isIndividual, setValue]);

  const initializeForm = useCallback(() => {
    if (!campaignData || !creatorData) return;

    applySharedOfferDefaults();

    if (isIndividual) {
      setValue("contentFormat", "");
      setValue(
        "compensationType",
        campaignData.compensation_type?.toUpperCase() || COMPENSATION_TYPE.PAID
      );
      setValue(
        "campaignType",
        campaignData.campaign_type?.toUpperCase?.() || ""
      );
      setValue("contentGuidelines", "");
    } else {
      setValue("contentFormat", deliverablesToContentFormatString(campaignData.deliverables));
      setValue(
        "compensationType",
        campaignData.compensation_type?.toUpperCase() || COMPENSATION_TYPE.PAID
      );
      setValue(
        "productPrice",
        toEmptyableNumberInputValue(
          campaignData.product_value ?? campaignData.product_price
        )
      );
      setValue("hashtags", campaignData.hashtags || "");
      setValue("mentions", campaignData.do_donts || "");
      setValue("inPersonRequired", campaignData.in_person_required || false);
      setValue("eligibleCountry", campaignData.creator_country || "");
      setValue("eligibleCity", campaignData.creator_city || "");
      setValue(
        "ageRange",
        campaignData.min_age && campaignData.max_age
          ? `${campaignData.min_age} - ${campaignData.max_age}`
          : ""
      );
      setValue("gender", campaignData.creator_gender || "");
      setValue("language", campaignData.creator_language || "");
    }
    replace(contractClausesFromSource(campaignData));
  }, [campaignData, creatorData, setValue, replace, isIndividual, applySharedOfferDefaults]);

  const formOpenedRef = useRef(false);
  useEffect(() => {
    if (!show) {
      formOpenedRef.current = false;
      return;
    }
    if (formOpenedRef.current || !campaignData || !creatorData) return;
    formOpenedRef.current = true;
    initializeForm();
  }, [show, campaignData, creatorData, initializeForm]);

  // Reset form and preview when modal closes
  useEffect(() => {
    if (!show) {
      reset();
      setShowPreview(false);
    }
  }, [show, reset]);

  useEffect(() => {
    if (!isIndividual) return;
    if (campaignType === CAMPAIGN_TYPE.AFFILIATE) {
      if (compensationType !== COMPENSATION_TYPE.COMMISSION) {
        setValue("compensationType", COMPENSATION_TYPE.COMMISSION, { shouldValidate: true });
      }
    } else if (compensationType === COMPENSATION_TYPE.COMMISSION) {
      setValue("campaignType", CAMPAIGN_TYPE.AFFILIATE, { shouldValidate: true });
    }
  }, [isIndividual, campaignType, compensationType, setValue]);

  // Function to create enriched contract data for preview/submission
  const createEnrichedContractData = useCallback(
    (values) => {
      return {
        ...values,
        contentFormat: deliverablesToContentFormatString(values.contentFormat),
        totalCompensation: values.totalCompensation
          ? parseFloat(values.totalCompensation)
          : undefined,
        productPrice: values.productPrice ? parseFloat(values.productPrice) : undefined,
        customerDiscountPercent:
          values.customerDiscountPercent !== "" && values.customerDiscountPercent != null
            ? parseFloat(values.customerDiscountPercent)
            : campaignData?.customer_discount_percent != null
              ? Number(campaignData.customer_discount_percent)
              : undefined,
        campaignTitle: isIndividual
          ? "Individual Collaboration"
          : campaignData?.campaign_title || "",
        brandName: getBrandDisplayNameForContract(campaignData),
        creatorName:
          `${creatorData?.creator?.first_name || ""} ${creatorData?.creator?.last_name || ""}`.trim() ||
          "[Creator Name]",
        contractId: "DRAFT",
        partiesInvolved: getBrandDisplayNameForContract(campaignData),
        campaignDescription: isIndividual
          ? values.contentGuidelines || ""
          : campaignData?.short_description || campaignData?.description || "",
        contentGuidelines: isIndividual
          ? values.contentGuidelines || ""
          : campaignData?.style_guide || campaignData?.content_guidelines || "",
        campaignType: isIndividual ? values.campaignType || "" : campaignData?.campaign_type || "",
      };
    },
    [campaignData, creatorData, isIndividual]
  );

  // Payment required for paid offers and Affiliate (card on file for commission settlement)
  const isPaymentRequired = useCallback(() => {
    const compType = (compensationType || "").toUpperCase();
    const campType = (
      isIndividual ? campaignType : campaignData?.campaign_type
    )
      ?.toString?.()
      .toUpperCase?.();
    if (compType === COMPENSATION_TYPE.PAID) {
      return true;
    }
    if (compType === COMPENSATION_TYPE.GIFTED_PRODUCT) {
      return false;
    }
    if (campType === CAMPAIGN_TYPE.GIFTED) {
      return false;
    }
    if (
      compType === COMPENSATION_TYPE.COMMISSION ||
      campType === CAMPAIGN_TYPE.AFFILIATE
    ) {
      return true;
    }
    return true;
  }, [
    compensationType,
    campaignType,
    isIndividual,
    campaignData?.campaign_type,
  ]);

  const onSubmit = async (values) => {
    // Trigger validation for all fields to ensure errors are shown
    const isValid = await trigger();
    if (!isValid) {
      return;
    }

    const affiliateOffer =
      (isIndividual
        ? values.campaignType === CAMPAIGN_TYPE.AFFILIATE
        : campaignData?.campaign_type === CAMPAIGN_TYPE.AFFILIATE) ||
      values.compensationType === COMPENSATION_TYPE.COMMISSION;

    if (affiliateOffer && !hasPaymentMethod) {
      enqueueSnackbar(
        "Add a card in Settings → Payments → Payment Methods before sending an Affiliate offer.",
        { variant: "error" }
      );
      return;
    }

    // CRITICAL: Validate payment method exists before submission (only for paid offers)
    if (!affiliateOffer && isPaymentRequired() && !canFundCollaborations) {
      const errorMessage = !hasPaymentMethod
        ? "Payment method is required to send offers. Please add a card in Settings → Payments → Payment Methods."
        : "Complete Stripe business connection in Settings → Payments → Payment Methods before sending paid offers.";
      enqueueSnackbar(errorMessage, { variant: "error" });
      return;
    }

    // Prepare contract data for API
    const contractData = createEnrichedContractData(values);
    await onSendOffer(contractData);
  };

  const getCompensationInputLabel = useCallback(() => {
    switch (compensationType) {
      case COMPENSATION_TYPE.PAID:
        return "Total Compensation ($)";
      case COMPENSATION_TYPE.COMMISSION:
        return "Commission rate (%)";
      case COMPENSATION_TYPE.GIFTED_PRODUCT:
        return "Your cost per unit ($)";
      default:
        return "Compensation";
    }
  }, [compensationType]);

  const isCompensationRequired = useCallback(() => {
    return true;
  }, []);

  const handlePreviewContract = useCallback(() => {
    setShowPreview(true);
  }, []);

  const handleAddClause = useCallback(() => {
    if (clauseFields.length >= MAX_CONTRACT_CLAUSES) return;
    append({ title: "", body: "" });
  }, [append, clauseFields.length]);

  const handleUseSavedClause = useCallback(
    (clauseId) => {
      if (!clauseId || clauseFields.length >= MAX_CONTRACT_CLAUSES) return;
      const saved = savedClauses.find((clause) => clause.id === clauseId);
      if (!saved) return;
      const alreadyAdded = (getValues("additionalClauses") || []).some(
        (clause) => clause?.title?.trim() === saved.title && clause?.body?.trim() === saved.body
      );
      if (alreadyAdded) return;
      append({ title: saved.title, body: saved.body });
    },
    [append, clauseFields.length, getValues, savedClauses]
  );

  const handleSaveClause = useCallback(
    async (index) => {
      const clause = getValues(`additionalClauses.${index}`);
      const title = clause?.title?.trim();
      const body = clause?.body?.trim();
      if (!title || !body || savedClauses.length >= MAX_SAVED_CONTRACT_CLAUSES) return;
      setSavingClauseIndex(index);
      await dispatch(saveClause({ title, body }));
      setSavingClauseIndex(null);
    },
    [dispatch, getValues, savedClauses.length]
  );

  const deleteSavedClauseById = useCallback(
    async (clauseId) => {
      const result = await dispatch(deleteSavedClause(clauseId));
      return deleteSavedClause.fulfilled.match(result);
    },
    [dispatch]
  );

  const handleFormSubmit = useCallback(
    async (data) => {
      await trigger();
      await onSubmit(data);
    },
    [trigger, onSubmit]
  );

  const revisionsLimitValue = revisionsLimit?.toString?.() || "";
  const usageRightsValue = normalizeHireUsageRights(usageRights) || "no_usage";
  const exclusivityValue = normalizeHireExclusivity(exclusivityClause) || "none";
  const campaignTypeValue = campaignType || "";

  useEffect(() => {
    if (!show) return;
    const normalizedUsage = normalizeHireUsageRights(usageRights);
    if (usageRights && normalizedUsage && usageRights !== normalizedUsage) {
      setValue("usageRights", normalizedUsage, { shouldValidate: true });
    }
    const normalizedExclusivity = normalizeHireExclusivity(exclusivityClause);
    if (exclusivityClause && normalizedExclusivity && exclusivityClause !== normalizedExclusivity) {
      setValue("exclusivityClause", normalizedExclusivity, { shouldValidate: true });
    }
  }, [show, usageRights, exclusivityClause, setValue]);

  const usageRightsOption =
    HIRE_USAGE_RIGHTS_OPTIONS.find((option) => option.value === usageRightsValue) ||
    HIRE_USAGE_RIGHTS_OPTIONS[0];
  const exclusivityOption =
    HIRE_EXCLUSIVITY_CLAUSE_OPTIONS.find((option) => option.value === exclusivityValue) ||
    HIRE_EXCLUSIVITY_CLAUSE_OPTIONS[0];

  return {
    register,
    handleSubmit,
    errors,
    onSubmit,
    control,
    getValues,
    compensationType,
    customerDiscountPercent,
    setValue,
    reset,
    initializeForm,
    getCompensationInputLabel,
    isCompensationRequired,
    isSubmitting: isSubmitting || isLoading,
    trigger,
    createEnrichedContractData,
    hasPaymentMethod,
    canFundCollaborations,
    isCheckingPaymentMethod,
    showPreview,
    setShowPreview,
    handlePreviewContract,
    handleFormSubmit,
    revisionsLimitValue,
    usageRightsValue,
    exclusivityValue,
    usageRightsOption,
    exclusivityOption,
    campaignTypeValue,
    clauseFields,
    savedClauses,
    savingClauseIndex,
    isLoadingSavedClauses,
    maxContractClauses: MAX_CONTRACT_CLAUSES,
    maxSavedClauses: MAX_SAVED_CONTRACT_CLAUSES,
    clauseBodyMax: CONTRACT_CLAUSE_BODY_MAX,
    handleAddClause,
    handleRemoveClause: remove,
    handleUseSavedClause,
    handleSaveClause,
    deleteSavedClauseById,
    isIndividualCollaboration: isIndividual,
    isPaymentRequired,
    refreshPaymentStatus,
    isAffiliateOffer,
    isCompensationTypeLocked,
    chargeSummary,
  };
}
