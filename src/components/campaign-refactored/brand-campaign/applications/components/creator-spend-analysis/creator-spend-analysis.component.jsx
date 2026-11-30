import ConfirmationModal from "@/common/components/confirmation-modal/confirmation-modal.component";
import CustomButton from "@/common/components/custom-button/custom-button.component";
import CustomInput from "@/common/components/custom-input/custom-input.component";
import CustomSwitch from "@/common/components/custom-switch/custom-switch.component";
import SimpleSelect from "@/common/components/dropdowns/simple-select/simple-select";
import { SkeletonCardGrid } from "@/common/components/loader/skeleton-loader.component";
import Modal from "@/common/components/modal/modal.component";
import NotFound from "@/common/components/not-found/not-found.component";
import { COLLABORATION_TYPE } from "@/common/constants/campaign.constant";
import { CREATOR_CARD_GRID_GAP_CLASS } from "@/common/constants/creator-card-layout.constant";
import { isDemoCampaign } from "@/common/utils/demo-campaign.util";
import { formatDateOrNA, getTodayHtmlDateInputValue } from "@/common/utils/date.utils";
import FilterModal from "@/components/campaign-refactored/brand-campaign/discover/components/discover-creators/components/filter-modal/filter-modal.component";
import DiscoverPagination from "@/components/campaign-refactored/brand-campaign/discover/components/discover-creators/components/discover-pagination/discover-pagination.component";
import CreatorCard from "@/components/campaign-refactored/creator-card/creator-card.component";
import ApplicationsSubtabToggle from "../applications-subtab-toggle/applications-subtab-toggle.component";
import AppliedCreatorsSection from "../applied-creators-section/applied-creators-section.component";
import PinnedInvitedSection from "../pinned-invited-section/pinned-invited-section.component";
import { Menu, MenuItem } from "@mui/material";
import { EllipsisVertical, Filter, LayoutGrid, List, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import useCreatorSpendAnalysis from "./use-creator-spend-analysis.hook";

const GRID_CLASS = `mb-8 grid grid-cols-1 justify-items-stretch ${CREATOR_CARD_GRID_GAP_CLASS} sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`;

const CreatorSpendAnalysis = ({
  selectedCampaign,
  appliedCreatorsData,
  appliedCreatorsLoading,
  onCreatorSelect,
  onClearCreator,
  filters,
  onCampaignSelect,
  onFilterChange,
  onFiltersReplace,
  onClearFilters,
  fetchIndividualCollaborations: fetchFromHook,
  onSwitchToRejected,
  applicationsSubTab,
  onApplicationsSubTabChange,
  subTabCounts,
  displayCreators,
  currentPage = 1,
  creatorsTotal = 0,
  hasNextCreatorsPage = false,
  onPageChange,
  onOpenBoard,
}) => {
  const {
    showFilterModal,
    setShowFilterModal,
    filterType,
    setFilterType,
    isMultiCreator,
    isSwitchingMode,
    individualCollaborations,
    sortedAppliedCreators,
    pinnedAppliedCreators,
    unpinnedAppliedCreators,
    pinnedIndividualCreators,
    unpinnedIndividualCreators,
    individualCollaborationsLoading,
    campaignsData,
    campaignsLoading,
    filteredCampaignOptions,
    selectedCampaignValue,
    handleToggleChange,
    handleCreatorPreview,
    handleSaveToShortlist,
    confirmSaveToShortlist,
    savingShortlistId,
    showSaveToShortlistModal,
    setShowSaveToShortlistModal,
    shortlists,
    mapCreatorForCard,
    handleCampaignChange,
    handleSortChange,
    sortValue,
    sortOptions,
    handleNicheToggle,
    handlePlatformToggle,
    handleFollowerSelect,
    handleFollowerRangeChange,
    handleGenderSelect,
    handleAgeSelect,
    handleLanguageToggle,
    handleAudienceGenderSelect,
    handleAudienceAgeToggle,
    handleAudienceCountryToggle,
    handleFiltersChange,
    handleAudienceFiltersChange,
    handleClearAllFilters,
    handleApplyFilters,
    showCloseListingMenu,
    isSelectedCampaignListingOpen,
    isClosingListing,
    menuAnchorEl,
    showCloseListingModal,
    campaignToClose,
    handleMenuOpen,
    handleMenuClose,
    handleRequestCloseListing,
    handleCancelCloseListing,
    handleConfirmCloseListing,
    showExtendDeadlineModal,
    campaignToExtendDeadline,
    extendDeadlineValue,
    extendDeadlineError,
    isExtendingDeadline,
    handleRequestExtendDeadline,
    handleCancelExtendDeadline,
    handleExtendDeadlineChange,
    handleConfirmExtendDeadline,
  } = useCreatorSpendAnalysis({
    selectedCampaign,
    appliedCreatorsData,
    appliedCreatorsLoading,
    onCreatorSelect,
    onClearCreator,
    filters,
    onCampaignSelect,
    onFilterChange,
    onFiltersReplace,
    onClearFilters,
    fetchIndividualCollaborations: fetchFromHook,
    applicationsSubTab,
    displayCreators,
  });

  const listRef = useRef(null);
  const previousPageRef = useRef(currentPage);

  useEffect(() => {
    if (previousPageRef.current === currentPage) return;
    previousPageRef.current = currentPage;
    listRef.current?.scrollTo({ top: 0 });
  }, [currentPage]);

  const leftContentLoading =
    campaignsLoading ||
    isSwitchingMode ||
    (selectedCampaign && (appliedCreatorsLoading || individualCollaborationsLoading));

  const renderCreatorCard = (sourceRow, index = 0) => {
    const mapped = mapCreatorForCard(sourceRow);
    const rowKey = sourceRow.id || sourceRow.creator?.id || mapped.id;

    return (
      <div key={rowKey} onClick={() => handleCreatorPreview(sourceRow)}>
        <CreatorCard
          creator={mapped}
          tab="applications"
          isInvited={mapped.isInvited}
          urgencyLabel={mapped.urgencyLabel}
          urgencyTier={mapped.urgencyTier}
          onCreatorPreview={() => handleCreatorPreview(sourceRow)}
          onSaveToShortlist={handleSaveToShortlist}
          onRemoveFromShortlist={() => {}}
          onInviteClick={() => {}}
          inertSocialLinks={isDemoCampaign(selectedCampaign)}
          prioritizeImages={index < 8}
        />
      </div>
    );
  };

  const isIndividualCampaign =
    selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-gray-100">
      <div className="relative z-30 shrink-0 border-b border-gray-200 bg-white shadow-sm">
        <div className="p-2.5 sm:p-4">
          <div className="mb-2 flex flex-col gap-2 sm:mb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="w-full min-w-0 sm:w-[280px] rounded-lg bg-gray-100 p-3">
              <CustomSwitch
                label="Campaign Type"
                checked={isMultiCreator}
                onChange={(event) => handleToggleChange(event.target.checked)}
                rightLabelText={isMultiCreator ? "Multi-Creator" : "Individual Creator"}
                parentDivClassName="justify-between"
              />
            </div>
            <div className="flex w-full flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:items-center sm:justify-end sm:gap-2">
              <CustomButton
                text="Applicant Summary"
                onClick={() => {
                  if (!selectedCampaign?.id) return;
                  window.open(
                    `/campaign/applicant-summary?campaignId=${selectedCampaign.id}`,
                    "_blank",
                    "noopener,noreferrer",
                  );
                }}
                disabled={!selectedCampaign?.id}
                className="btn-primary w-full shrink-0 sm:w-auto"
              />
              {onSwitchToRejected ? (
                <CustomButton
                  text="Rejected"
                  onClick={onSwitchToRejected}
                  className="btn-outline w-full shrink-0 sm:w-auto"
                />
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
            {isMultiCreator ? (
              <div className="flex w-full min-w-0 items-center gap-2 sm:max-w-[min(100%,320px)] lg:flex-1 lg:gap-3">
                <div className="min-w-0 flex-1">
                  <SimpleSelect
                    placeHolder="Select a campaign"
                    options={filteredCampaignOptions}
                    isLoading={campaignsLoading}
                    value={selectedCampaignValue}
                    onChange={handleCampaignChange}
                  />
                </div>
                {showCloseListingMenu && selectedCampaign ? (
                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {!isSelectedCampaignListingOpen ? (
                      <span className="rounded-md bg-gray-200 px-1.5 py-1.5 text-[10px] font-semibold text-gray-600 sm:px-2 sm:py-1.5 sm:text-xs">
                        Listing closed
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleMenuOpen}
                      disabled={isClosingListing || isExtendingDeadline}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label="Campaign options"
                    >
                      <EllipsisVertical className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {isMultiCreator && onApplicationsSubTabChange ? (
              <div className="flex w-full justify-center lg:w-auto lg:shrink-0">
                <ApplicationsSubtabToggle
                  activeSubTab={applicationsSubTab}
                  onSubTabChange={onApplicationsSubTabChange}
                  counts={subTabCounts}
                />
              </div>
            ) : null}

            <div className="flex w-full flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:items-center sm:justify-end sm:gap-2 lg:ml-0 lg:flex-1 lg:justify-end">
              <div className="min-w-0 w-full sm:w-44 md:w-[180px] md:max-w-[230px]">
                <SimpleSelect
                  placeHolder="Sort by"
                  options={sortOptions}
                  value={sortValue}
                  onChange={handleSortChange}
                />
              </div>
              <div className="flex w-full flex-nowrap items-center gap-2 sm:w-auto">
                <CustomButton
                  text="Filters"
                  onClick={() => setShowFilterModal(true)}
                  startIcon={<Filter className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden />}
                  className="btn-outline min-w-0 flex-1 sm:flex-none md:min-w-[106px]"
                />
                {onOpenBoard ? (
                  <>
                    <CustomButton
                      text="Board"
                      title="Campaign Board"
                      className="btn-outline min-w-0 shrink-0 px-2 sm:hidden"
                      startIcon={<LayoutGrid className="h-3.5 w-3.5 shrink-0" />}
                      onClick={onOpenBoard}
                    />
                    <CustomButton
                      text="Campaign Board"
                      title="Campaign Board"
                      className="btn-outline hidden shrink-0 whitespace-nowrap sm:inline-flex sm:w-auto md:min-w-[148px]"
                      startIcon={<LayoutGrid className="h-4 w-4 shrink-0" />}
                      onClick={onOpenBoard}
                    />
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={listRef}
        className="relative z-0 min-h-0 flex-1 overflow-y-auto overflow-anchor-none overscroll-contain p-2.5 sm:p-4"
      >
        {leftContentLoading &&
        (isIndividualCampaign
          ? pinnedIndividualCreators.length + unpinnedIndividualCreators.length === 0
          : sortedAppliedCreators.length === 0) ? (
          <SkeletonCardGrid count={8} gridClass={GRID_CLASS} />
        ) : selectedCampaign ? (
          <>
            {isIndividualCampaign ? (
              <div className="mb-4 rounded-lg border bg-white p-3 sm:mb-6 sm:p-4">
                <h2 className="text-[10px] font-semibold leading-snug text-gray-900 sm:text-sm">
                  {`${creatorsTotal} individual collaboration${creatorsTotal === 1 ? "" : "s"}`}
                </h2>
              </div>
            ) : null}

            {isIndividualCampaign ? (
              Array.isArray(individualCollaborations) && individualCollaborations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <NotFound
                    title="No Creators Found"
                    description="No individual collaborations found at this time. Invite creators to start collaborating."
                  />
                </div>
              ) : pinnedIndividualCreators.length === 0 &&
                unpinnedIndividualCreators.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <NotFound
                    title="No Creators Found"
                    description="No creators match your search. Try a different name."
                  />
                </div>
              ) : (
                <>
                  <PinnedInvitedSection
                    pinnedCreators={pinnedIndividualCreators}
                    renderCreatorCard={renderCreatorCard}
                    gridClass={GRID_CLASS}
                  />
                  <AppliedCreatorsSection
                    pinnedCreators={pinnedIndividualCreators}
                    unpinnedCreators={unpinnedIndividualCreators}
                    renderCreatorCard={renderCreatorCard}
                    gridClass={GRID_CLASS}
                  />
                </>
              )
            ) : sortedAppliedCreators.length > 0 ? (
              pinnedAppliedCreators.length === 0 && unpinnedAppliedCreators.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <NotFound
                    title="No Creators Found"
                    description="No creators match your search. Try a different name."
                  />
                </div>
              ) : (
                <>
                  <PinnedInvitedSection
                    pinnedCreators={pinnedAppliedCreators}
                    renderCreatorCard={renderCreatorCard}
                    gridClass={GRID_CLASS}
                  />
                  <AppliedCreatorsSection
                    pinnedCreators={pinnedAppliedCreators}
                    unpinnedCreators={unpinnedAppliedCreators}
                    renderCreatorCard={renderCreatorCard}
                    gridClass={GRID_CLASS}
                  />
                </>
              )
            ) : (
              <div className="flex flex-col items-center justify-center py-20">
                <NotFound
                  title="No Creators Found"
                  description={
                    applicationsSubTab === "negotiations"
                      ? "No creators in negotiations for this campaign yet."
                      : "No creators have applied to this campaign yet. Try adjusting your filters or selecting a different campaign."
                  }
                />
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20">
            <NotFound
              title="No Campaign Selected"
              description="Select a campaign to view applications."
            />
          </div>
        )}
        {selectedCampaign ? (
          <DiscoverPagination
            currentPage={currentPage}
            totalCount={creatorsTotal}
            shownCount={
              isIndividualCampaign
                ? pinnedIndividualCreators.length + unpinnedIndividualCreators.length
                : pinnedAppliedCreators.length + unpinnedAppliedCreators.length
            }
            hasNext={hasNextCreatorsPage}
            isBusy={leftContentLoading}
            onPageChange={onPageChange}
          />
        ) : null}
      </div>

      <FilterModal
        show={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        filterType={filterType}
        setFilterType={setFilterType}
        filters={
          filters
            ? {
                ...filters,
                minFollowers: filters.minFollowers ?? filters.min_followers ?? "",
                minFollowersTo: filters.minFollowersTo ?? filters.max_followers ?? "",
                maxFollowers: filters.maxFollowers ?? filters.max_followers ?? "",
                minRating: filters.minRating ?? filters.min_rating ?? "",
                maxRating: filters.maxRating ?? filters.max_rating ?? "",
                state: filters.state || "",
                state_short: filters.stateShort || filters.state_short || "",
                city: filters.city || "",
                city_country_code: filters.city_country_code || "",
                countries: Array.isArray(filters.countries) ? filters.countries : [],
                country_code: filters.country_code || "",
                niches: Array.isArray(filters.niches) ? filters.niches : [],
                platforms: Array.isArray(filters.platforms) ? filters.platforms : [],
                languages: Array.isArray(filters.languages) ? filters.languages : [],
              }
            : {}
        }
        audienceFilters={
          filters
            ? {
                audienceGender: filters.audienceGender || "",
                audienceAgeRanges: filters.audienceAgeRanges || [],
                audienceCountries: filters.audienceCountries || [],
                audienceCity: filters.audienceCity || "",
              }
            : {}
        }
        onNicheToggle={handleNicheToggle}
        onPlatformToggle={handlePlatformToggle}
        onFollowerRangeChange={handleFollowerRangeChange}
        onGenderSelect={handleGenderSelect}
        onAgeSelect={handleAgeSelect}
        onLanguageToggle={handleLanguageToggle}
        onAudienceGenderSelect={handleAudienceGenderSelect}
        onAudienceAgeToggle={handleAudienceAgeToggle}
        onAudienceCountryToggle={handleAudienceCountryToggle}
        onFiltersChange={handleFiltersChange}
        onAudienceFiltersChange={handleAudienceFiltersChange}
        onClearAllFilters={handleClearAllFilters}
        onApplyFilters={handleApplyFilters}
      />

      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          elevation: 3,
          sx: { minWidth: 220, borderRadius: 2, mt: 1 },
        }}
      >
        <MenuItem
          onClick={handleRequestExtendDeadline}
          disabled={isExtendingDeadline}
          sx={{ fontSize: "0.8125rem", py: 1.25, px: 2, whiteSpace: "normal" }}
        >
          Extend application deadline
        </MenuItem>
        <MenuItem
          onClick={handleRequestCloseListing}
          disabled={isClosingListing || !isSelectedCampaignListingOpen}
          sx={{ fontSize: "0.8125rem", py: 1.25, px: 2, whiteSpace: "normal" }}
        >
          Close listing to new applicants
        </MenuItem>
      </Menu>

      <ConfirmationModal
        show={showCloseListingModal}
        onCancel={handleCancelCloseListing}
        close={handleCancelCloseListing}
        onConfirm={handleConfirmCloseListing}
        message="Close listing to new applicants?"
        messageStyling="text-center text-sm font-semibold text-gray-900 sm:text-base"
        content={
          campaignToClose?.campaign_title
            ? `${campaignToClose.campaign_title} will be removed from Discover+ and will no longer accept new applications or hires.`
            : "This campaign will be removed from Discover+ and will no longer accept new applications or hires."
        }
        subContent="Existing applicants and hired creators are not affected."
        contentStyling="mt-2 max-w-sm text-center text-[10px] leading-snug text-gray-600 sm:text-xs"
        subContentStyling="mt-2 max-w-sm text-center text-[10px] text-gray-500 sm:text-xs"
        cancelText="Cancel"
        confirmText="Close listing"
        confirmLoading={isClosingListing}
        confirmLoadingText="Closing"
      />

      <Modal
        title="Extend application deadline"
        show={showExtendDeadlineModal}
        onClose={handleCancelExtendDeadline}
      >
        <div className="space-y-3">
          <p className="text-[10px] leading-snug text-gray-600 sm:text-xs">
            {campaignToExtendDeadline?.campaign_title
              ? `Update the deadline for ${campaignToExtendDeadline.campaign_title}. Choosing a future date reopens the listing to new applicants.`
              : "Choose a new application deadline. A future date reopens the listing to new applicants."}
          </p>
          <p className="text-[10px] text-gray-500 sm:text-xs">
            Current deadline: {formatDateOrNA(campaignToExtendDeadline?.application_deadline)}
          </p>
          <CustomInput
            label="New application deadline"
            type="date"
            name="extend_application_deadline"
            value={extendDeadlineValue}
            onChange={handleExtendDeadlineChange}
            inputProps={{ min: getTodayHtmlDateInputValue() }}
            isRequired
            errors={
              extendDeadlineError
                ? { extend_application_deadline: { message: extendDeadlineError } }
                : null
            }
          />
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <CustomButton
              text="Cancel"
              onClick={handleCancelExtendDeadline}
              className="btn-outline w-full sm:w-auto"
              disabled={isExtendingDeadline}
            />
            <CustomButton
              text="Save deadline"
              onClick={handleConfirmExtendDeadline}
              className="btn-primary w-full sm:w-auto"
              disabled={isExtendingDeadline}
              loading={isExtendingDeadline}
              loadingText="Saving"
            />
          </div>
        </div>
      </Modal>

      <Modal
        title="Save to Shortlist"
        show={showSaveToShortlistModal}
        onClose={() => {
          if (savingShortlistId) return;
          setShowSaveToShortlistModal(false);
        }}
      >
        <div>
          <h5 className="mb-2 font-bold text-primary">Click the shortlist to save</h5>
          <hr className="border border-primary" />
          {shortlists.length === 0 ? (
            <NotFound
              title="No Shortlists Found"
              description="Create a shortlist first to save creators."
              icon={List}
              showAnimation={false}
              className="py-8"
            />
          ) : (
            <ul className="mt-4 space-y-2">
              {shortlists.map((shortlist) => {
                const isSaving = savingShortlistId === shortlist.id;
                return (
                  <li key={shortlist.id}>
                    <div
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 p-2 text-sm transition-all ${
                        savingShortlistId && !isSaving
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:border-primary hover:bg-indigo-50"
                      }`}
                      onClick={() => {
                        if (savingShortlistId) return;
                        confirmSaveToShortlist(shortlist.id);
                      }}
                    >
                      <span className="min-w-0 truncate">{shortlist.name}</span>
                      {isSaving && (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default CreatorSpendAnalysis;
