import { useState } from "react";
import InvitationModal from "@/components/campaign-refactored/shared/invitation-modal/invitation-modal.component";
import FilterModal from "./components/filter-modal/filter-modal.component";
import CategoryView from "./components/category-view/category-view.component";
import DiscoverView from "./components/discover-view/discover-view.component";
import ShortlistView from "./components/shortlist-view/shortlist-view.component";
import useDiscoverCreators from "./use-discover-creators.hook";

function DiscoverCreators({
  selectedShortlist,
  setSelectedShortlist,
  handleCreatorPreview,
  handleSaveToShortlist,
  getSortedCreators,
  handleRemoveFromShortlist,
  handleBulkRemoveFromShortlist,
  handleInviteToApply,
  onRefreshCampaigns,
  isCampaignsLoading = false,
  userCampaigns = [],
}) {
  const [scrollParent, setScrollParent] = useState(null);
  const {
    scrollRefs,
    creators,
    nicheCategories,
    isDiscoverInitialLoading,
    isDiscoverRefetching,
    isLoadingMore,
    totalCreatorsCount,
    currentPage,
    filters,
    setFilters,
    audienceFilters,
    setAudienceFilters,
    searchKeyword,
    selectedSort,
    setSelectedSort,
    selectedCategory,
    filteredCreators,
    showInviteModal,
    selectedCreator,
    selectedCreators,
    showFilterModal,
    setShowFilterModal,
    filterType,
    setFilterType,
    hasActiveFilters,
    hasMoreCreators,
    handleNewCampaignClick,
    handleNicheToggle,
    handlePlatformToggle,
    handleFollowerRangeChange,
    handleGenderSelect,
    handleAgeSelect,
    handleLanguageToggle,
    handleAudienceGenderSelect,
    handleAudienceAgeToggle,
    handleAudienceCountryToggle,
    handleSeeMoreClick,
    handleBackToDiscover,
    clearAllFilters,
    handleInviteClick,
    handleBulkInvite,
    handleCloseInviteModal,
    handleInviteSent,
    handleSearchChange,
    handleApplyFilters,
    handlePageChange,
  } = useDiscoverCreators({ onInviteSent: handleInviteToApply });

  const changePage = async (page) => {
    const changed = await handlePageChange(page);
    if (changed) scrollParent?.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  const handleBackClick = () => {
    handleBackToDiscover(setSelectedShortlist);
  };

  const shortlistCreators = selectedShortlist ? getSortedCreators() : [];
  const showEmptyCanvas =
    (selectedShortlist && shortlistCreators.length === 0) ||
    (selectedCategory && !selectedShortlist && filteredCreators.length === 0) ||
    (!selectedShortlist &&
      !selectedCategory &&
      !isDiscoverInitialLoading &&
      creators.length === 0 &&
      nicheCategories.length === 0);

  return (
    <div
      ref={setScrollParent}
      className={`flex min-h-0 min-w-0 flex-1 flex-col p-2 sm:p-4 ${showEmptyCanvas ? "bg-white" : "bg-gray-100"}`}
    >
      {selectedShortlist && (
        <ShortlistView
          selectedShortlist={selectedShortlist}
          getSortedCreators={getSortedCreators}
          onBackClick={handleBackClick}
          onCreatorPreview={handleCreatorPreview}
          onSaveToShortlist={handleSaveToShortlist}
          onRemoveFromShortlist={handleRemoveFromShortlist}
          onBulkRemoveFromShortlist={handleBulkRemoveFromShortlist}
          onInviteClick={handleInviteClick}
          onBulkInvite={handleBulkInvite}
        />
      )}

      {selectedCategory && !selectedShortlist && (
        <CategoryView
          selectedCategory={selectedCategory}
          filteredCreators={filteredCreators}
          onBackClick={handleBackClick}
          onCreatorPreview={handleCreatorPreview}
          onSaveToShortlist={handleSaveToShortlist}
          onRemoveFromShortlist={handleRemoveFromShortlist}
          onInviteClick={handleInviteClick}
          currentPage={currentPage}
          totalCreatorsCount={totalCreatorsCount}
          hasMoreCreators={hasMoreCreators}
          isPageLoading={isLoadingMore || isDiscoverRefetching}
          onPageChange={changePage}
        />
      )}

      {!selectedShortlist && !selectedCategory && (
        <DiscoverView
          isDiscoverInitialLoading={isDiscoverInitialLoading}
          isDiscoverRefetching={isDiscoverRefetching}
          searchKeyword={searchKeyword}
          selectedSort={selectedSort}
          hasActiveFilters={hasActiveFilters}
          filters={filters}
          audienceFilters={audienceFilters}
          creators={creators}
          nicheCategories={nicheCategories}
          scrollRefs={scrollRefs}
          onSearchChange={handleSearchChange}
          onSortChange={setSelectedSort}
          isPageLoading={isLoadingMore}
          hasMoreCreators={hasMoreCreators}
          totalCreatorsCount={totalCreatorsCount}
          currentPage={currentPage}
          onFilterClick={() => setShowFilterModal(true)}
          onNewCampaignClick={handleNewCampaignClick}
          onNicheToggle={handleNicheToggle}
          onPlatformToggle={handlePlatformToggle}
          onFollowerRangeChange={handleFollowerRangeChange}
          onGenderSelect={handleGenderSelect}
          onAgeSelect={handleAgeSelect}
          onLanguageToggle={handleLanguageToggle}
          onAudienceGenderSelect={handleAudienceGenderSelect}
          onAudienceAgeToggle={handleAudienceAgeToggle}
          onAudienceCountryToggle={handleAudienceCountryToggle}
          onFiltersChange={setFilters}
          onAudienceFiltersChange={setAudienceFilters}
          onClearAllFilters={clearAllFilters}
          onSeeMoreClick={handleSeeMoreClick}
          onCreatorPreview={handleCreatorPreview}
          onSaveToShortlist={handleSaveToShortlist}
          onRemoveFromShortlist={handleRemoveFromShortlist}
          onInviteClick={handleInviteClick}
          onBulkInvite={handleBulkInvite}
          onBulkSaveToShortlist={handleSaveToShortlist}
          onPageChange={changePage}
        />
      )}

      <FilterModal
        show={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        filterType={filterType}
        setFilterType={setFilterType}
        filters={filters}
        audienceFilters={audienceFilters}
        onNicheToggle={handleNicheToggle}
        onPlatformToggle={handlePlatformToggle}
        onFollowerRangeChange={handleFollowerRangeChange}
        onGenderSelect={handleGenderSelect}
        onAgeSelect={handleAgeSelect}
        onLanguageToggle={handleLanguageToggle}
        onAudienceGenderSelect={handleAudienceGenderSelect}
        onAudienceAgeToggle={handleAudienceAgeToggle}
        onAudienceCountryToggle={handleAudienceCountryToggle}
        onFiltersChange={setFilters}
        onAudienceFiltersChange={setAudienceFilters}
        onClearAllFilters={clearAllFilters}
        onApplyFilters={handleApplyFilters}
      />

      <InvitationModal
        isOpen={showInviteModal}
        onClose={handleCloseInviteModal}
        selectedCreator={selectedCreator}
        selectedCreators={selectedCreators}
        userCampaigns={userCampaigns}
        onRefreshCampaigns={onRefreshCampaigns}
        isCampaignsLoading={isCampaignsLoading}
        onInviteSent={handleInviteSent}
      />
    </div>
  );
}

export default DiscoverCreators;
