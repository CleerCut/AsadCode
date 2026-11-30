import CreatorCard from "@/components/campaign-refactored/creator-card/creator-card.component";
import { CREATOR_CARD_GRID_CLASS } from "@/common/constants/creator-card-layout.constant";

const CreatorGrid = ({
  creators,
  isShortlist = false,
  isBulkMode = false,
  selectedCreatorIds,
  onCreatorPreview,
  onCreatorToggle,
  onSaveToShortlist,
  onRemoveFromShortlist,
  onInviteClick,
}) => {
  return (
    <div className="w-full">
      <div className={`${CREATOR_CARD_GRID_CLASS} w-full items-start`}>
        {creators.map((creator, index) => (
          <div key={creator.id} className="w-[18rem] max-w-full">
            <CreatorCard
              creator={creator}
              creatorType={creator.creator_profile?.creator_type}
              isShortlist={isShortlist}
              isBulkMode={isBulkMode}
              isSelected={Boolean(selectedCreatorIds?.has?.(creator.id))}
              onCreatorPreview={onCreatorPreview}
              onCreatorToggle={onCreatorToggle}
              onSaveToShortlist={onSaveToShortlist}
              onRemoveFromShortlist={onRemoveFromShortlist}
              onInviteClick={onInviteClick}
              tab="discover"
              prioritizeImages={index < 8}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default CreatorGrid;
