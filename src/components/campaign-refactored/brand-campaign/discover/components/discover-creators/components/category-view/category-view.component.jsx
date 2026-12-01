import ViewHeader from "../view-header/view-header.component";
import CreatorGrid from "../creator-grid/creator-grid.component";
import DiscoverPagination from "../discover-pagination/discover-pagination.component";
import NotFound from "@/common/components/not-found/not-found.component";

const CategoryView = ({
  selectedCategory,
  filteredCreators,
  onBackClick,
  onCreatorPreview,
  onSaveToShortlist,
  onRemoveFromShortlist,
  onInviteClick,
  currentPage = 1,
  totalCreatorsCount = 0,
  hasMoreCreators = false,
  isPageLoading = false,
  onPageChange,
}) => {
  return (
    <div className="space-y-4">
      <ViewHeader
        title={selectedCategory.name}
        count={totalCreatorsCount || filteredCreators.length}
        showBackButton={true}
        onBackClick={onBackClick}
      />
      {filteredCreators.length === 0 ? (
        <NotFound
          title="No Creators Found"
          description="No creators found. Try adjusting your search or filters."
          showAnimation={false}
          className="bg-white"
        />
      ) : (
        <div className="space-y-4">
          <CreatorGrid
            creators={filteredCreators}
            onCreatorPreview={onCreatorPreview}
            onSaveToShortlist={onSaveToShortlist}
            onRemoveFromShortlist={onRemoveFromShortlist}
            onInviteClick={onInviteClick}
          />
          <DiscoverPagination
            currentPage={currentPage}
            totalCount={totalCreatorsCount}
            shownCount={filteredCreators.length}
            hasNext={hasMoreCreators}
            isBusy={isPageLoading}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default CategoryView;
