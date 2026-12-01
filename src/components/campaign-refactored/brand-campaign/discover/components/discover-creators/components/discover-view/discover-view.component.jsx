import { Bookmark, Loader2, UserPlus, X } from "lucide-react";
import { SkeletonCardGrid } from "@/common/components/loader/skeleton-loader.component";
import CustomButton from "@/common/components/custom-button/custom-button.component";
import { CREATOR_CARD_GRID_CLASS } from "@/common/constants/creator-card-layout.constant";
import PageHeader from "../page-header/page-header.component";
import ActiveFilters from "../active-filters/active-filters.component";
import CreatorGrid from "../creator-grid/creator-grid.component";
import NicheCategory from "../niche-category/niche-category.component";
import DiscoverPagination from "../discover-pagination/discover-pagination.component";
import NotFound from "@/common/components/not-found/not-found.component";
import useDiscoverView from "./use-discover-view.hook";

const DiscoverView = ({
  isDiscoverInitialLoading = false,
  isDiscoverRefetching = false,
  searchKeyword,
  selectedSort,
  isPageLoading = false,
  hasMoreCreators = false,
  totalCreatorsCount = 0,
  currentPage = 1,
  hasActiveFilters,
  filters,
  audienceFilters,
  creators,
  nicheCategories,
  scrollRefs,
  onSearchChange,
  onSortChange,
  onFilterClick,
  onNewCampaignClick,
  onNicheToggle,
  onPlatformToggle,
  onFollowerRangeChange,
  onGenderSelect,
  onAgeSelect,
  onLanguageToggle,
  onAudienceGenderSelect,
  onAudienceAgeToggle,
  onAudienceCountryToggle,
  onFiltersChange,
  onAudienceFiltersChange,
  onClearAllFilters,
  onSeeMoreClick,
  onCreatorPreview,
  onSaveToShortlist,
  onRemoveFromShortlist,
  onInviteClick,
  onBulkInvite,
  onBulkSaveToShortlist,
  onPageChange,
}) => {
  const shownCreatorsCount = creators.length;
  const paginationBusy = isPageLoading || isDiscoverRefetching;

  const {
    isBulkMode,
    selectedCreatorIds,
    selectedCount,
    shownCount,
    allShownSelected,
    handleEnterBulkMode,
    handleCreatorToggle,
    handleSelectAllShown,
    handleClearSelection,
    handleBulkInvite,
    handleBulkSaveToShortlist,
  } = useDiscoverView({
    creators,
    onBulkInvite,
    onBulkSaveToShortlist,
  });

  const pagination = (
    <DiscoverPagination
      currentPage={currentPage}
      totalCount={totalCreatorsCount}
      shownCount={shownCreatorsCount}
      hasNext={hasMoreCreators}
      isBusy={paginationBusy}
      onPageChange={onPageChange}
    />
  );

  const creatorGrid = (
    <CreatorGrid
      creators={creators}
      isBulkMode={isBulkMode}
      selectedCreatorIds={selectedCreatorIds}
      onCreatorPreview={onCreatorPreview}
      onCreatorToggle={handleCreatorToggle}
      onSaveToShortlist={onSaveToShortlist}
      onRemoveFromShortlist={onRemoveFromShortlist}
      onInviteClick={onInviteClick}
    />
  );

  const showFilteredOrSearchLayout = hasActiveFilters() || searchKeyword || selectedSort;
  const canBulkSelect = creators.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discover Creators"
        description="Find the perfect creators for your campaigns"
        searchKeyword={searchKeyword}
        onSearchChange={onSearchChange}
        selectedSort={selectedSort}
        onSortChange={onSortChange}
        onFilterClick={onFilterClick}
        onNewCampaignClick={onNewCampaignClick}
        onBulkSelectClick={handleEnterBulkMode}
        isBulkMode={isBulkMode}
        showBulkSelect={canBulkSelect}
      />

      {isBulkMode && canBulkSelect && (
        <div className="rounded-lg border border-gray-200 bg-white">
          <div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <label className="inline-flex h-9 min-h-9 cursor-pointer items-center gap-2 rounded-md border border-primary bg-white px-3 text-xs font-medium text-primary sm:h-10 sm:min-h-10">
                <input
                  type="checkbox"
                  checked={allShownSelected}
                  onChange={handleSelectAllShown}
                  className="h-4 w-4 rounded border-primary/40 text-primary focus:ring-primary"
                />
                Select all {shownCount} shown
              </label>
              <div className="inline-flex h-9 min-h-9 items-center rounded-md border border-primary bg-white px-3 sm:h-10 sm:min-h-10">
                <span className="text-xs font-semibold text-primary">
                  {selectedCount} selected
                </span>
              </div>
              {selectedCount === 0 && (
                <span className="text-[10px] text-gray-500 sm:text-xs">
                  Select at least one creator
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <CustomButton
                text="Invite to Apply"
                onClick={handleBulkInvite}
                disabled={selectedCount === 0}
                startIcon={<UserPlus className="h-3 w-3 sm:h-4 sm:w-4" />}
                className="btn-primary flex-1 sm:flex-none"
              />
              <CustomButton
                text="Add to Shortlist"
                onClick={handleBulkSaveToShortlist}
                disabled={selectedCount === 0}
                startIcon={<Bookmark className="h-3 w-3 sm:h-4 sm:w-4" />}
                className="btn-outline flex-1 sm:flex-none"
              />
              <CustomButton
                text="Clear Selection"
                onClick={handleClearSelection}
                startIcon={<X className="h-3 w-3 sm:h-4 sm:w-4" />}
                className="btn-outline flex-1 sm:flex-none"
              />
            </div>
          </div>
        </div>
      )}

      {hasActiveFilters() && (
        <ActiveFilters
          filters={filters}
          audienceFilters={audienceFilters}
          onNicheToggle={onNicheToggle}
          onPlatformToggle={onPlatformToggle}
          onFollowerRangeChange={onFollowerRangeChange}
          onGenderSelect={onGenderSelect}
          onAgeSelect={onAgeSelect}
          onLanguageToggle={onLanguageToggle}
          onAudienceGenderSelect={onAudienceGenderSelect}
          onAudienceAgeToggle={onAudienceAgeToggle}
          onAudienceCountryToggle={onAudienceCountryToggle}
          onFiltersChange={onFiltersChange}
          onAudienceFiltersChange={onAudienceFiltersChange}
          onClearAllFilters={onClearAllFilters}
        />
      )}

      {showFilteredOrSearchLayout || isBulkMode ? (
        <div className="relative min-h-[280px] space-y-4">
          {paginationBusy ? (
            <div
              className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow-sm"
              aria-busy="true"
              aria-label="Loading creators"
            >
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : null}
          {isDiscoverInitialLoading && creators.length === 0 ? (
            <SkeletonCardGrid count={8} gridClass={CREATOR_CARD_GRID_CLASS} />
          ) : creators.length === 0 ? (
            <NotFound
              title="No Creators Found"
              description="Try adjusting your search or filters."
              showAnimation={false}
              className="bg-white"
            />
          ) : (
            <div className="space-y-4">
              {creatorGrid}
              {pagination}
            </div>
          )}
        </div>
      ) : (
        <div className="relative min-h-[320px] space-y-6">
          {paginationBusy ? (
            <div
              className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow-sm"
              aria-busy="true"
              aria-label="Loading creators"
            >
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : null}
          {isDiscoverInitialLoading && nicheCategories.length === 0 && creators.length === 0 ? (
            <SkeletonCardGrid count={8} gridClass={CREATOR_CARD_GRID_CLASS} />
          ) : nicheCategories.length === 0 && creators.length === 0 ? (
            <NotFound
              title="No Creators Found"
              description="No creators found. Try adjusting your search or filters."
              showAnimation={false}
              className="bg-white"
            />
          ) : nicheCategories.length === 0 ? (
            <div className="space-y-4">
              {creatorGrid}
              {pagination}
            </div>
          ) : (
            <div className="space-y-6">
              {nicheCategories.map((category) => (
                <NicheCategory
                  key={category.id}
                  category={category}
                  scrollRef={(el) => {
                    scrollRefs.current[category.id] = el;
                  }}
                  onSeeMoreClick={onSeeMoreClick}
                  onCreatorPreview={onCreatorPreview}
                  onSaveToShortlist={onSaveToShortlist}
                  onRemoveFromShortlist={onRemoveFromShortlist}
                  onInviteClick={onInviteClick}
                />
              ))}
              {pagination}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DiscoverView;
