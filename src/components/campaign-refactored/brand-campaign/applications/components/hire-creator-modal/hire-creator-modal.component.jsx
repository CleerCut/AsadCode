import CustomButton from "@/common/components/custom-button/custom-button.component";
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
import { AlertCircle, CreditCard, FileText, Package, RefreshCw, Scale, ScrollText, Wallet } from "lucide-react";
import ContractPreviewModal from "../contract-preview-modal/contract-preview-modal.component";
import useHireCreator from "./use-hire-creator.hook";

function SectionHeading({ icon: Icon, children }) {
  return (
    <h3 className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-900">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      {children}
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
    setValue,
    watch,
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
  } = useHireCreator({
    creatorData,
    campaignData,
    onSendOffer,
    isLoading,
    showModal: show,
    onClose,
  });

  return (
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
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5 animate-ping" />
            <div className="flex-1">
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
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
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
                value={watch?.compensationType || COMPENSATION_TYPE.PAID}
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
                  watch?.customerDiscountPercent === "" ||
                  watch?.customerDiscountPercent == null
                    ? ""
                    : String(watch.customerDiscountPercent)
                }
                errors={errors}
                placeholder="0"
                disabled={!isIndividualCollaboration}
                readOnly={!isIndividualCollaboration}
                isRequired={isIndividualCollaboration}
              />
            )}
            {watch?.compensationType === COMPENSATION_TYPE.COMMISSION && !isAffiliateOffer && (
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

        {/* Additional Clause (Optional) */}
        <div className="space-y-3">
          <SectionHeading icon={ScrollText}>Additional Clause (Optional)</SectionHeading>
          <CustomInput
            label="Clause Title"
            register={register}
            name="additionalClauseTitle"
            errors={errors}
            placeholder="Enter clause title"
          />
          <div className="space-y-1.5">
            <TextArea
              label="Clause Body"
              register={register}
              name="additionalClauseBody"
              errors={errors}
              placeholder="Enter clause body"
            />
            <p className="text-right text-xs leading-5 text-gray-500">
              {watch?.additionalClauseBody?.length || 0}/{2000} characters remaining
            </p>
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
                <div className="flex items-center justify-between gap-3">
                  <span>Creator payment</span>
                  <span className="tabular-nums">{chargeSummary.creatorLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>CleerCut commission</span>
                  <span className="tabular-nums">{chargeSummary.commissionLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-indigo-200 pt-2.5 font-semibold">
                  <span>Total charged now</span>
                  <span className="tabular-nums">{chargeSummary.totalLabel}</span>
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
        contractData={createEnrichedContractData(watch)}
      />
    </Modal>
  );
}
