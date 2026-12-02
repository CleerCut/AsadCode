import CustomButton from "@/common/components/custom-button/custom-button.component";
import CustomInput from "@/common/components/custom-input/custom-input.component";
import { Skeleton } from "@/common/components/loader/skeleton-loader.component";
import Modal from "@/common/components/modal/modal.component";
import { useCampaignTabBarMobileSlot } from "@/components/campaign-refactored/campaign-tab-bar-mobile-slot.context";
import { Check, List, Loader2, Plus, X } from "lucide-react";
import { useEffect } from "react";
import CreatorPreview from "./components/creator-preview/creator-preview.component";
import DiscoverCreators from "./components/discover-creators/discover-creators.component";
import ShortlistSidebar from "./components/shortlist-sidebar/shortlist-sidebar.component";
import useDiscover from "./use-discover.hook";

export default function BrandDiscover() {
  const {
    shortlists,
    selectedShortlist,
    setSelectedShortlist,
    isNewShortlistDialogOpen,
    setIsNewShortlistDialogOpen,
    newShortlistName,
    setNewShortlistName,
    previewCreator,
    isPreviewOpen,
    setIsPreviewOpen,
    saveToShortlistDialogOpen,
    creatorsToSave,
    savingShortlistId,
    saveToShortlistResult,
    showNewListForm,
    setShowNewListForm,
    newListName,
    setNewListName,
    isCreatingList,
    isSidebarCreating,
    handleCreateListFromSave,
    handleCloseSaveToShortlist,
    handleShortlistSelect,
    handleCreateShortlist,
    handleCreatorPreview,
    handleSaveToShortlist,
    confirmSaveToShortlist,
    getSortedCreators,
    handleRemoveFromShortlist,
    handleBulkRemoveFromShortlist,
    handleEditShortlist,
    handleDeleteShortlist,
    handleInviteToApply,
    handleRefreshCampaigns,
    isCampaignsLoading,
    userCampaigns,
    shortlistState,
    shortlistMenuOpen,
    setShortlistMenuOpen,
  } = useDiscover();

  const tabBarMobileSlot = useCampaignTabBarMobileSlot();
  const registerMobileSlot = tabBarMobileSlot?.registerMobileSlot;
  const clearMobileSlot = tabBarMobileSlot?.clearMobileSlot;

  useEffect(() => {
    if (!registerMobileSlot || !clearMobileSlot) return;
    registerMobileSlot(
      <button
        type="button"
        onClick={() => setShortlistMenuOpen(true)}
        className="inline-flex min-h-[30px] w-10 shrink-0 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 sm:min-h-8 md:min-h-9"
        aria-label="Open shortlists"
      >
        <List className="h-4 w-4 text-primary" strokeWidth={2} aria-hidden />
      </button>
    );
    return () => {
      clearMobileSlot();
    };
  }, [registerMobileSlot, clearMobileSlot, setShortlistMenuOpen]);

  const closeShortlistDrawer = () => setShortlistMenuOpen(false);

  return (
    <div className="relative flex w-full flex-1 flex-col bg-white md:flex-row md:items-start">
      {shortlistMenuOpen ? (
        <div
          className="fixed inset-0 z-[100] bg-black/40 md:hidden"
          aria-hidden
          onClick={closeShortlistDrawer}
        />
      ) : null}

      <div
        className={`sticky top-0 z-20 flex h-[calc(100dvh-3.5rem)] shrink-0 flex-col self-start overflow-hidden border-gray-200 bg-gradient-to-b from-gray-50 to-white md:w-72 md:border-r max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-[110] max-md:h-dvh max-md:w-[min(100vw,20rem)] max-md:max-w-sm max-md:border-r max-md:shadow-2xl ${
          shortlistMenuOpen
            ? "max-md:translate-x-0"
            : "max-md:pointer-events-none max-md:-translate-x-full"
        }`}
      >
        <ShortlistSidebar
          shortlists={shortlists}
          selectedShortlist={selectedShortlist}
          handleShortlistSelect={handleShortlistSelect}
          handleEditShortlist={handleEditShortlist}
          handleDeleteShortlist={handleDeleteShortlist}
          handleCreateShortlist={handleCreateShortlist}
          newShortlistName={newShortlistName}
          setNewShortlistName={setNewShortlistName}
          shortlistState={shortlistState}
          isCreatingShortlist={isSidebarCreating}
          onCloseDrawer={closeShortlistDrawer}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <DiscoverCreators
          selectedShortlist={selectedShortlist}
          setSelectedShortlist={setSelectedShortlist}
          handleCreatorPreview={handleCreatorPreview}
          handleSaveToShortlist={handleSaveToShortlist}
          getSortedCreators={getSortedCreators}
          handleRemoveFromShortlist={handleRemoveFromShortlist}
          handleBulkRemoveFromShortlist={handleBulkRemoveFromShortlist}
          handleInviteToApply={handleInviteToApply}
          onRefreshCampaigns={handleRefreshCampaigns}
          isCampaignsLoading={isCampaignsLoading}
          userCampaigns={userCampaigns}
        />
      </div>

      <Modal
        title="Create New Shortlist"
        show={isNewShortlistDialogOpen}
        onClose={() => setIsNewShortlistDialogOpen(false)}
      >
        <CustomInput
          label="Shortlist Name"
          placeholder="Enter shortlist name"
          value={newShortlistName}
          onChange={(e) => setNewShortlistName(e.target.value)}
        />
        <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <CustomButton
            onClick={() => setIsNewShortlistDialogOpen(false)}
            text="Cancel"
            className="btn-cancel w-full sm:w-auto !text-xs sm:!text-sm !py-2"
          />
          <CustomButton
            onClick={handleCreateShortlist}
            text="Create"
            className="w-full sm:w-auto !text-xs sm:!text-sm !py-2"
          />
        </div>
      </Modal>

      <Modal
        title="Creator Preview"
        show={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        size="lg"
      >
        <CreatorPreview previewCreator={previewCreator} setIsPreviewOpen={setIsPreviewOpen} />
      </Modal>

      <Modal
        title="Save to Shortlist"
        show={saveToShortlistDialogOpen}
        onClose={handleCloseSaveToShortlist}
      >
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h5 className="min-w-0 text-sm font-bold text-primary sm:text-base">
              {creatorsToSave?.length || 0} selected
            </h5>
            <button
              type="button"
              onClick={() => {
                if (savingShortlistId || isCreatingList) return;
                setShowNewListForm((open) => !open);
              }}
              disabled={Boolean(savingShortlistId) || isCreatingList}
              aria-label="New list"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <hr className="border border-primary" />
          {saveToShortlistResult ? (
            <div className="mt-3 space-y-2">
              {saveToShortlistResult.added?.length > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 sm:text-sm">
                  <p className="mb-2 font-semibold">
                    Added to {saveToShortlistResult.shortlistName}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {saveToShortlistResult.added.map((name, index) => (
                      <span
                        key={`added-${index}-${name}`}
                        className="rounded-md border border-emerald-300 bg-white px-2 py-1 text-[11px] font-medium text-emerald-800 sm:text-xs"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {saveToShortlistResult.alreadyIn?.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:text-sm">
                  <p className="mb-2 font-semibold">
                    Already in {saveToShortlistResult.shortlistName}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {saveToShortlistResult.alreadyIn.map((name, index) => (
                      <span
                        key={`already-${index}-${name}`}
                        className="rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-medium text-amber-800 sm:text-xs"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {saveToShortlistResult.failed?.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 sm:text-sm">
                  <p className="mb-2 font-semibold">Could not add:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {saveToShortlistResult.failed.map((name, index) => (
                      <span
                        key={`failed-${index}-${name}`}
                        className="rounded-md border border-red-300 bg-white px-2 py-1 text-[11px] font-medium text-red-700 sm:text-xs"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
          <div className="mt-4 space-y-2">
            {showNewListForm && (
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <CustomInput
                    name="newListName"
                    placeholder="List name"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    disabled={Boolean(savingShortlistId) || isCreatingList}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !isCreatingList) {
                        event.preventDefault();
                        handleCreateListFromSave();
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewListForm(false);
                    setNewListName("");
                  }}
                  disabled={isCreatingList}
                  aria-label="Cancel"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCreateListFromSave}
                  disabled={isCreatingList || Boolean(savingShortlistId) || !newListName.trim()}
                  aria-label="Create list"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCreatingList ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}
            {shortlistState.getAllShortlists?.isLoading && shortlists.length === 0 ? (
              <ul className="space-y-2" aria-hidden>
                {[1, 2, 3].map((row) => (
                  <li key={row} className="rounded-lg border border-gray-200 p-2">
                    <Skeleton className="h-4 w-2/3" />
                  </li>
                ))}
              </ul>
            ) : shortlists.length === 0 ? (
              <p className="px-1 py-3 text-center text-xs text-gray-500 sm:text-sm">No lists yet.</p>
            ) : (
              <ul className="space-y-2">
                {shortlists.map((shortlist) => {
                  const isSaving = savingShortlistId === shortlist.id && !isCreatingList;
                  const saveBusy = Boolean(savingShortlistId) || isCreatingList;
                  return (
                    <li key={shortlist.id}>
                      <div
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 p-2 text-xs transition-all sm:text-sm ${
                          saveBusy && !isSaving
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer hover:border-primary hover:bg-indigo-50"
                        }`}
                        onClick={() => {
                          if (saveBusy) return;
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
        </div>
      </Modal>
    </div>
  );
}
