import CustomButton from "@/common/components/custom-button/custom-button.component";
import DeleteConfirmationModal from "@/common/components/delete-confirmation-modal/delete-confirmation-modal.component";
import CustomInput from "@/common/components/custom-input/custom-input.component";
import SimpleSelect from "@/common/components/dropdowns/simple-select/simple-select";
import { Skeleton } from "@/common/components/loader/skeleton-loader.component";
import Modal from "@/common/components/modal/modal.component";
import TextArea from "@/common/components/text-area/text-area.component";
import { CAMPAIGN_TYPE, COMPENSATION_TYPE } from "@/common/constants/campaign.constant";
import {
  CAMPAIGN_TYPE_OPTIONS,
  COMPENSATION_TYPE_OPTIONS,
  HIRE_EXCLUSIVITY_CLAUSE_OPTIONS,
  HIRE_USAGE_RIGHTS_OPTIONS,
  REVISION_LIMIT_OPTIONS,
} from "@/common/constants/options.constant";
import {
  normalizeHireExclusivity,
  normalizeHireUsageRights,
} from "@/common/utils/contract-terms.util";
import { useMemo, useState } from "react";
import { useWatch } from "react-hook-form";
import { AlertCircle, Bookmark, Check, ClipboardList, CreditCard, FileText, Loader2, Package, Plus, RefreshCw, Scale, ScrollText, Search, Trash2, Wallet } from "lucide-react";
import ContractPreviewModal from "../contract-preview-modal/contract-preview-modal.component";
import useHireCreator from "./use-hire-creator.hook";

function clauseTextsMatch(offerClause, savedClause) {
  return (
    offerClause?.title?.trim() === savedClause.title &&
    offerClause?.body?.trim() === savedClause.body
  );
}

function SavedClausesSection({
  savedClauses,
  isLoadingSavedClauses,
  maxSavedClauses,
  maxContractClauses,
  clauseCount,
  control,
  onUseSavedClause,
  onDeleteSavedClause,
}) {
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingClauseId, setDeletingClauseId] = useState(null);
  const offerClauses = useWatch({ control, name: "additionalClauses" }) || [];
  const filteredClauses = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return savedClauses;
    return savedClauses.filter((clause) =>
      `${clause.title || ""} ${clause.body || ""}`.toLowerCase().includes(needle)
    );
  }, [query, savedClauses]);

  const confirmDelete = async () => {
    if (!pendingDelete?.id) return;
    setDeletingClauseId(pendingDelete.id);
    const deleted = await onDeleteSavedClause(pendingDelete.id);
    setDeletingClauseId(null);
    if (deleted) setPendingDelete(null);
  };

  return (
    <div className="space-y-3 rounded-lg border-2 border-primary bg-white p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-2 rounded-md bg-primary px-2 py-1.5 text-white sm:px-2.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-primary">
            <Bookmark className="h-3.5 w-3.5" aria-hidden />
          </span>
          <p className="min-w-0 text-xs font-semibold leading-4">Saved clauses</p>
        </span>
        <span className="shrink-0 text-xs">
          {savedClauses.length}/{maxSavedClauses}
        </span>
      </div>
      <p className="text-xs leading-5 text-gray-600">
        Clauses saved on your account. Add one to this offer, or remove it from your account.
      </p>
      <CustomInput
        name="savedClauseSearch"
        placeholder="Search saved clauses"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        startIcon={<Search className="h-4 w-4 text-gray-500" aria-hidden />}
        disabled={savedClauses.length === 0 || isLoadingSavedClauses}
      />
      <div className="h-44 overflow-y-auto rounded-md border border-gray-200 bg-gray-50 p-1.5">
        {isLoadingSavedClauses ? (
          <ul className="space-y-1.5" aria-busy="true" aria-label="Loading saved clauses">
            {Array.from({ length: 3 }).map((_, index) => (
              <li
                key={`saved-clause-skeleton-${index}`}
                className="flex items-center gap-2 rounded-md border border-gray-200 bg-white px-2.5 py-2"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-2/5" />
                  <Skeleton className="h-2.5 w-4/5" />
                </div>
                <Skeleton circle className="h-7 w-7 shrink-0" />
                <Skeleton circle className="h-7 w-7 shrink-0" />
              </li>
            ))}
          </ul>
        ) : savedClauses.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs leading-5 text-gray-600">
            Nothing saved yet. Write a clause below, then use the tick to keep it here.
          </p>
        ) : filteredClauses.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs leading-5 text-gray-600">
            No saved clauses match that search.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {filteredClauses.map((clause, index) => {
              const alreadyOnOffer = offerClauses.some((item) => clauseTextsMatch(item, clause));
              const offerIsFull = clauseCount >= maxContractClauses;
              const isDeleting = deletingClauseId === clause.id;
              return (
                <li
                  key={`saved-clause-${clause.id || "row"}-${index}`}
                  className="flex items-center gap-2 rounded-md border border-gray-200 bg-white px-2.5 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-gray-900">{clause.title}</p>
                    <p className="truncate text-[11px] leading-4 text-gray-500">{clause.body}</p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-secondary-blue disabled:cursor-not-allowed disabled:bg-gray-300"
                    aria-label={
                      alreadyOnOffer
                        ? `${clause.title} is already on this offer`
                        : `Add saved clause ${clause.title}`
                    }
                    title={alreadyOnOffer ? "Already on this offer" : "Add to this offer"}
                    disabled={alreadyOnOffer || offerIsFull || isDeleting}
                    onClick={() => onUseSavedClause(clause.id)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-red-400"
                    aria-label={`Remove saved clause ${clause.title}`}
                    title="Remove from saved clauses"
                    disabled={isDeleting}
                    onClick={() => setPendingDelete(clause)}
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <DeleteConfirmationModal
        openConfirmationPopup={Boolean(pendingDelete)}
        setOpenConfirmationPopup={(open) => {
          if (!open && !deletingClauseId) setPendingDelete(null);
        }}
        mainText="Remove this saved clause?"
        subText={
          pendingDelete?.title
            ? `"${pendingDelete.title}" will be removed from your account. Offers that already use it are not changed.`
            : "This clause will be removed from your account."
        }
        confirmText="Delete"
        closeText="Cancel"
        confirmLoading={Boolean(deletingClauseId)}
        confirmLoadingText="Deleting"
        action={confirmDelete}
        type="delete"
        zIndex={2200}
      />
    </div>
  );
}

function OfferClauseCard({
  index,
  control,
  register,
  errors,
  clauseBodyMax,
  savedCount,
  maxSavedClauses,
  saving,
  onSave,
  onRemove,
}) {
  const clause = useWatch({ control, name: `additionalClauses.${index}` }) || {};
  const body = clause.body || "";
  const titleName = `additionalClauses.${index}.title`;
  const bodyName = `additionalClauses.${index}.body`;
  const clauseErrors = {
    [titleName]: errors.additionalClauses?.[index]?.title,
    [bodyName]: errors.additionalClauses?.[index]?.body,
  };
  const canSave =
    Boolean(clause.title?.trim()) && Boolean(body.trim()) && savedCount < maxSavedClauses;

  return (
    <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-2 rounded-md bg-gray-100 px-2 py-1.5 sm:px-2.5">
        <p className="min-w-0 text-xs font-semibold text-gray-800">Clause {index + 1}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-secondary-blue disabled:cursor-not-allowed disabled:bg-gray-300"
            aria-label={saving ? "Saving clause" : `Save clause ${index + 1}`}
            disabled={!canSave || saving}
            onClick={() => onSave(index)}
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800"
            aria-label={`Remove clause ${index + 1}`}
            onClick={() => onRemove(index)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <CustomInput
        label="Clause Title"
        register={register}
        name={titleName}
        errors={clauseErrors}
        placeholder="Enter clause title"
      />
      <div className="space-y-1.5">
        <TextArea
          label="Clause Body"
          register={register}
          name={bodyName}
          errors={clauseErrors}
          placeholder="Enter clause body"
        />
        <p className="break-words text-right text-xs leading-5 text-gray-500">
          {Math.max(clauseBodyMax - body.length, 0).toLocaleString()} characters remaining
        </p>
      </div>
    </div>
  );
}

function SectionHeading({ icon: Icon, children, action = null }) {
  return (
    <h3
      className={`flex gap-2 rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-2 text-sm font-semibold text-gray-900 sm:gap-2.5 sm:px-3 ${
        action ? "flex-col sm:flex-row sm:items-center" : "items-center"
      }`}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 break-words leading-5">{children}</span>
      </span>
      {action ? <span className="w-full min-w-0 shrink-0 sm:ml-auto sm:w-auto">{action}</span> : null}
    </h3>
  );
}

export default function HireCreatorModal({
  show,
  onClose,
  creatorData,
  campaignData,
  onSendOffer,
  isLoading = false,
  demoBlockedMessage = "",
}) {
  const {
    register,
    handleSubmit,
    errors,
    control,
    getValues,
    compensationType,
    customerDiscountPercent,
    setValue,
    getCompensationInputLabel,
    isCompensationRequired,
    createEnrichedContractData,
    hasPaymentMethod,
    canFundCollaborations,
    isCheckingPaymentMethod,
    isPaymentRequired,
    showPreview,
    setShowPreview,
    handlePreviewContract,
    handleFormSubmit,
    isSubmitting,
    revisionsLimitValue,
    usageRightsValue,
    exclusivityValue,
    usageRightsOption,
    exclusivityOption,
    campaignTypeValue,
    isIndividualCollaboration,
    refreshPaymentStatus,
    isAffiliateOffer,
    isCompensationTypeLocked,
    chargeSummary,
    clauseFields,
    savedClauses,
    savingClauseIndex,
    isLoadingSavedClauses,
    maxContractClauses,
    maxSavedClauses,
    clauseBodyMax,
    handleAddClause,
    handleRemoveClause,
    handleUseSavedClause,
    handleSaveClause,
    deleteSavedClauseById,
  } = useHireCreator({
    creatorData,
    campaignData,
    onSendOffer,
    isLoading,
    showModal: show,
    onClose,
  });

  return (
    <>
    <Modal title="Review & Send Offer" show={show} onClose={onClose} size="lg">
      {demoBlockedMessage ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 sm:text-sm">
          {demoBlockedMessage}
        </div>
      ) : null}
      {/* Payment Method Warning — paid offers need Connect; Affiliate needs card on file */}
      {((isAffiliateOffer && !hasPaymentMethod) ||
        (!isAffiliateOffer && isPaymentRequired() && !canFundCollaborations)) && (
        <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 animate-ping text-yellow-600" />
              <div className="min-w-0 flex-1">
              <p className="mb-1 text-xs font-medium text-yellow-900 sm:text-sm">
                {isAffiliateOffer || !hasPaymentMethod
                  ? "Payment method required"
                  : "Stripe business connection required"}
              </p>
              <p className="text-[10px] text-yellow-700 sm:text-xs">
                {isAffiliateOffer
                  ? "Add a card in Settings → Payments → Payment Methods before sending an Affiliate offer. Commission is charged later when sales settle."
                  : !hasPaymentMethod
                    ? "Add a card before sending paid offers. Your card is charged the creator payment plus CleerCut commission when you send the offer. Stripe holds the funds until the work is complete."
                    : "Complete Stripe business onboarding under Payment Methods before sending paid offers. The charge runs when you send the offer, and Stripe holds the funds until the work is complete."}
              </p>
              </div>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={refreshPaymentStatus}
                disabled={isCheckingPaymentMethod}
                className="inline-flex h-8 min-h-8 w-full items-center justify-center gap-1.5 rounded-md border border-yellow-300 bg-white px-2.5 text-xs font-medium text-yellow-800 transition-colors hover:bg-yellow-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-8 sm:px-0"
                aria-label="Refresh payment status"
                title="Refresh payment status"
              >
                <RefreshCw
                  className={`h-4 w-4 shrink-0 ${isCheckingPaymentMethod ? "animate-spin" : ""}`}
                  aria-hidden
                />
                <span className="sm:hidden">Refresh status</span>
              </button>
              <CustomButton
                text="Open payment settings"
                className="btn-primary w-full sm:w-auto"
                onClick={() => {
                  window.open(
                    "/settings/payments/payment-methods",
                    "_blank",
                    "noopener,noreferrer"
                  );
                }}
              />
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* General Information */}
        <div className="space-y-3">
          <SectionHeading icon={FileText}>General Information</SectionHeading>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <CustomInput
              label="Campaign Title"
              value={
                isIndividualCollaboration
                  ? "Individual Collaboration"
                  : campaignData?.campaign_title || ""
              }
              disabled
            />
            <CustomInput label="Contract ID" value="DRAFT" disabled />
            <CustomInput
              label="Start Date"
              type="date"
              register={register}
              name="startDate"
              errors={errors}
              isRequired={true}
            />
          </div>
        </div>

        {/* Deliverables */}
        <div className="space-y-3">
          <SectionHeading icon={Package}>Deliverables</SectionHeading>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <CustomInput
              label="1st Draft Deadline (Optional)"
              type="date"
              register={register}
              name="firstDraftDeadline"
              errors={errors}
            />
            <CustomInput
              label="Completion Deadline"
              type="date"
              register={register}
              name="completionDeadline"
              errors={errors}
              isRequired={true}
            />
            <SimpleSelect
              label="Revisions Limit"
              options={REVISION_LIMIT_OPTIONS}
              defaultValue={revisionsLimitValue}
              onChange={(option) => setValue("revisionsLimit", option.value)}
              errors={errors}
              name="revisionsLimit"
            />
          </div>
          <div className="w-full">
            <TextArea
              label="Content Format(s)"
              register={register}
              name="contentFormat"
              errors={errors}
              placeholder="e.g., 1 TikTok, 3 Instagram Stories"
              isRequired={true}
            />
          </div>
          {isIndividualCollaboration && (
            <div className="w-full">
              <TextArea
                label="Content Guidelines / Brief"
                register={register}
                name="contentGuidelines"
                errors={errors}
                placeholder="Enter content guidelines and brief for this collaboration..."
                isRequired={true}
              />
            </div>
          )}
        </div>

        {/* Payment Terms */}
        <div className="space-y-3">
          <SectionHeading icon={Wallet}>Payment Terms</SectionHeading>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {isIndividualCollaboration && (
              <div>
                <SimpleSelect
                  label="Campaign Type"
                  options={CAMPAIGN_TYPE_OPTIONS}
                  value={campaignTypeValue}
                  onChange={(option) =>
                    setValue("campaignType", option?.value || "", {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  errors={errors}
                  name="campaignType"
                  isRequired={true}
                />
              </div>
            )}
            <div>
              <SimpleSelect
                label="Compensation Type"
                options={COMPENSATION_TYPE_OPTIONS}
                value={compensationType || COMPENSATION_TYPE.PAID}
                onChange={(option) =>
                  setValue("compensationType", option?.value || COMPENSATION_TYPE.PAID, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                errors={errors}
                name="compensationType"
                isDisabled={isCompensationTypeLocked}
              />
            </div>
            {isCompensationRequired() && (
              <CustomInput
                label={getCompensationInputLabel()}
                type="number"
                register={register}
                name="totalCompensation"
                errors={errors}
                placeholder="0"
                isRequired={true}
              />
            )}
            {isAffiliateOffer && (
              <CustomInput
                label="Discount for the shopper (%)"
                type="number"
                name="customerDiscountPercent"
                register={register}
                value={
                  customerDiscountPercent === "" || customerDiscountPercent == null
                    ? ""
                    : String(customerDiscountPercent)
                }
                errors={errors}
                placeholder="0"
                disabled={!isIndividualCollaboration}
                readOnly={!isIndividualCollaboration}
                isRequired={isIndividualCollaboration}
              />
            )}
            {compensationType === COMPENSATION_TYPE.COMMISSION && !isAffiliateOffer && (
              <CustomInput
                label="Product Price ($)"
                type="number"
                register={register}
                name="productPrice"
                errors={errors}
                placeholder="e.g. 200"
              />
            )}
          </div>
          {isAffiliateOffer && !isIndividualCollaboration ? (
            <p className="text-xs leading-5 text-gray-600">
              Shopper discount is fixed for the campaign. Commission rate can be adjusted for this
              creator before you send the offer.
            </p>
          ) : null}
          {isIndividualCollaboration && campaignTypeValue === CAMPAIGN_TYPE.UGC && (
            <p className="text-xs leading-5 text-gray-600">
              UGC: the creator timeline has two steps (recorded → draft delivery). They are not
              asked to submit a published post link.
            </p>
          )}
        </div>

        {/* Legal & Compliance */}
        <div className="space-y-3">
          <SectionHeading icon={Scale}>Legal & Compliance</SectionHeading>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <SimpleSelect
                label="Exclusivity Clause"
                options={HIRE_EXCLUSIVITY_CLAUSE_OPTIONS}
                value={exclusivityOption}
                onChange={(option) =>
                  setValue(
                    "exclusivityClause",
                    normalizeHireExclusivity(option?.value) || "none",
                    {
                      shouldValidate: true,
                      shouldDirty: true,
                    }
                  )
                }
                errors={errors}
                name="exclusivityClause"
              />
            </div>
            <div>
              <SimpleSelect
                label="Usage Rights"
                options={HIRE_USAGE_RIGHTS_OPTIONS}
                value={usageRightsOption}
                onChange={(option) =>
                  setValue(
                    "usageRights",
                    normalizeHireUsageRights(option?.value) || "no_usage",
                    {
                      shouldValidate: true,
                      shouldDirty: true,
                    }
                  )
                }
                errors={errors}
                name="usageRights"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <SectionHeading
            icon={ScrollText}
            action={
              <CustomButton
                text={clauseFields.length ? "Add another clause" : "Add clause"}
                className="btn-primary w-full !h-8 !min-h-8 !min-w-0 !px-3 !text-xs sm:w-auto"
                type="button"
                onClick={handleAddClause}
                disabled={clauseFields.length >= maxContractClauses}
              />
            }
          >
            Additional Clauses (Optional)
          </SectionHeading>
          <p className="text-xs leading-5 text-gray-500">
            Add up to {maxContractClauses} clauses. Each clause can be up to {clauseBodyMax.toLocaleString()} characters.
          </p>
          <SavedClausesSection
            savedClauses={savedClauses}
            isLoadingSavedClauses={isLoadingSavedClauses}
            maxSavedClauses={maxSavedClauses}
            maxContractClauses={maxContractClauses}
            clauseCount={clauseFields.length}
            control={control}
            onUseSavedClause={handleUseSavedClause}
            onDeleteSavedClause={deleteSavedClauseById}
          />
          <div className="space-y-3 rounded-lg border border-gray-300 bg-gray-50 p-2.5 sm:p-3">
            <div className="flex items-center justify-between gap-2 rounded-md bg-gray-800 px-2 py-1.5 text-white sm:px-2.5">
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-gray-800">
                  <ClipboardList className="h-3.5 w-3.5" aria-hidden />
                </span>
                <p className="min-w-0 text-xs font-semibold leading-4">Clauses on this offer</p>
              </span>
              <span className="shrink-0 text-xs">
                {clauseFields.length}/{maxContractClauses}
              </span>
            </div>
            {clauseFields.length === 0 ? (
              <p className="rounded-md border border-dashed border-gray-300 bg-white px-2.5 py-3 text-xs leading-5 text-gray-600">
                No clauses on this offer yet. Add a new clause, or choose one from your saved clauses.
              </p>
            ) : (
              clauseFields.map((field, index) => (
                <OfferClauseCard
                  key={"offer-clause-" + index}
                  index={index}
                  control={control}
                  register={register}
                  errors={errors}
                  clauseBodyMax={clauseBodyMax}
                  savedCount={savedClauses.length}
                  maxSavedClauses={maxSavedClauses}
                  saving={savingClauseIndex === index}
                  onSave={handleSaveClause}
                  onRemove={handleRemoveClause}
                />
              ))
            )}
          </div>
        </div>

        {chargeSummary ? (
          <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 sm:p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-indigo-200 bg-white text-indigo-700">
                <CreditCard className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-sm font-semibold text-indigo-950">Charge when you send</h3>
            </div>
            {chargeSummary.loading ? (
              <div className="space-y-2.5" aria-busy="true" aria-label="Calculating commission">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-14" />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-indigo-200 pt-2.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <Skeleton className="h-3 w-4/5" />
              </div>
            ) : chargeSummary.unavailable ? (
              <p className="text-xs leading-5 text-indigo-800">
                Commission is calculated when you send the offer. The creator payment and CleerCut
                commission are charged together, and Stripe holds the funds until the work is
                complete.
              </p>
            ) : (
              <div className="space-y-2.5 text-sm text-indigo-950">
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0">Creator payment</span>
                  <span className="shrink-0 tabular-nums">{chargeSummary.creatorLabel}</span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0">CleerCut commission</span>
                  <span className="shrink-0 tabular-nums">{chargeSummary.commissionLabel}</span>
                </div>
                <div className="flex items-start justify-between gap-3 border-t border-indigo-200 pt-2.5 font-semibold">
                  <span className="min-w-0">Total charged now</span>
                  <span className="shrink-0 tabular-nums">{chargeSummary.totalLabel}</span>
                </div>
                <div className="space-y-1.5 border-t border-indigo-200 pt-2.5 text-xs leading-5 text-indigo-800">
                  <p>{chargeSummary.reason}</p>
                  <p>Stripe holds this payment until the collaboration is complete.</p>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end sm:gap-3">
          <CustomButton
            text="Save Draft"
            className="btn-outline w-full sm:w-auto"
            type="button"
            onClick={() => {}}
          />
          <CustomButton
            text="Preview Contract"
            className="btn-secondary w-full sm:w-auto"
            type="button"
            onClick={handlePreviewContract}
          />
          <CustomButton
            text="Send Offer"
            className="btn-primary w-full sm:w-auto"
            type="submit"
            loading={isSubmitting}
            disabled={
              isSubmitting ||
              (isAffiliateOffer
                ? !hasPaymentMethod
                : isPaymentRequired() && !canFundCollaborations) ||
              isCheckingPaymentMethod
            }
          />
        </div>
      </form>

      {/* Contract Preview Modal */}
      <ContractPreviewModal
        show={showPreview}
        onClose={() => setShowPreview(false)}
        contractData={createEnrichedContractData(getValues())}
      />
    </Modal>
    </>
  );
}
