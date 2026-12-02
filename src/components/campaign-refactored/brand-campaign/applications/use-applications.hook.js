import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  createContract,
  getAppliedCreators,
  rejectCreator,
  sendContract,
  getAllBrandCampaigns,
} from "@/provider/features/campaigns/campaigns.slice";
import {
  getBrandIndividualCollaborations,
  rejectInvitation,
} from "@/provider/features/invitation/invitation.slice";
import { setSelectedCampaign as setSelectedCampaignContext } from "@/provider/features/campaign-context/campaign-context.slice";
import useMessageThread from "@/components/campaign-refactored/shared/message-thread-modal/use-message-thread.hook";
import { avatar } from "@/common/constants/auth.constant";
import { COLLABORATION_TYPE } from "@/common/constants/campaign.constant";
import {
  DEMO_MUTATION_MESSAGES,
  isDemoCampaign,
} from "@/common/utils/demo-campaign.util";
import {
  creatorBelongsToApplicationsSubTab,
  filterCampaignsOwnedByBrand,
  splitCreatorsByApplicationsSubTab,
} from "@/common/utils/campaign.utils";
import { getUser } from "@/common/utils/users.util";
import { isMobileViewport } from "@/common/utils/viewport.utils";
import { ensureAppliedCreatorsUiFilters } from "@/common/utils/normalize-applied-creators-filters.util";
import { refreshBrandPipelineData } from "@/common/utils/pipeline-refresh.util";
import { buildAppliedCreatorThreadInitialMessages } from "@/common/utils/message-thread-initial-messages.util";
import usePipelineBackgroundRefresh from "@/common/hooks/use-pipeline-background-refresh.hook";
import {
  readPersistedApplicationsSort,
  persistApplicationsSort,
  APPLICATIONS_SUB_TAB_DEFAULT_SORT,
  APPLICATIONS_PAGE_LIMIT,
} from "@/common/constants/applications-sort.constant";
import { applyLivePipelineUrgency } from "@/common/utils/creator-urgency.util";
import {
  normalizeHireExclusivity,
  normalizeHireUsageRights,
} from "@/common/utils/contract-terms.util";

const APPLICATIONS_LIST_STATUSES = ["PENDING", "NEGOTIATIONS"];

function toApiUsageRights(raw) {
  const normalized = normalizeHireUsageRights(raw);
  if (!normalized) return "no_usage";
  if (normalized === "no_usage" || normalized === "permanent") return normalized;
  return `${normalized}_months`;
}

function toApiExclusivity(raw) {
  const normalized = normalizeHireExclusivity(raw);
  if (!normalized || normalized === "none") return "none";
  return `${normalized}_months`;
}

function useBrandApplications() {
  const dispatch = useDispatch();
  const hasRestoredFromContext = useRef(false);
  const lastRestoredCampaignIdRef = useRef(null);
  const hasRequestedBrandCampaignsRef = useRef(false);

  const { selectedCampaignId } = useSelector((state) => state.campaignContext || {});
  const isMultiCreator = useSelector(
    (state) => state.campaignContext?.isBrandCampaignMultiCreatorMode ?? true
  );
  const {
    data: campaignsData,
    isLoading: campaignsLoading,
    isSuccess: campaignsSuccess,
    isError: campaignsError,
  } = useSelector((state) => state.campaigns.getAllBrandCampaigns || {});

  const {
    data: appliedCreatorsData,
    isLoading: appliedCreatorsLoading,
    isSuccess: appliedCreatorsSuccess,
    campaignId: appliedCreatorsCampaignId,
    pagination: appliedCreatorsPagination,
  } = useSelector((state) => state.campaigns.getAppliedCreators || {});
  const { isSuccess: rejectSuccess } = useSelector((state) => state.campaigns.rejectCreator || {});
  const { data: individualCollaborationsData, isLoading: individualCollaborationsLoading, pagination: individualCollaborationsPagination } =
    useSelector((state) => state.invitation.getBrandIndividualCollaborations || {});
  const { isSuccess: rejectInvitationSuccess } = useSelector(
    (state) => state.invitation.rejectInvitation || {}
  );

  const { isSuccess: reinstateInvitationSuccess } = useSelector(
    (state) => state.invitation.reinstateInvitation || {}
  );
  const { messages: allMessages } = useSelector((state) => state.chat);
  const {
    isLoading: createContractLoading,
    isSuccess: createContractSuccess,
    isError: createContractError,
  } = useSelector((state) => state.campaigns.createContract || {});
  const {
    isLoading: sendContractLoading,
    isSuccess: sendContractSuccess,
    isError: sendContractError,
  } = useSelector((state) => state.campaigns.sendContract || {});

  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [mobilePane, setMobilePane] = useState("list");
  const autoSelectedForCampaignRef = useRef(null);
  const refreshTimeoutRef = useRef(null);
  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [hireDemoMessage, setHireDemoMessage] = useState("");
  const [hireCreatorData, setHireCreatorData] = useState(null);
  const [selectedCampaignForHire, setSelectedCampaignForHire] = useState(null);
  const [showRejectConfirmation, setShowRejectConfirmation] = useState(false);
  const [rejectDemoMessage, setRejectDemoMessage] = useState("");
  const [applicationsSubTab, setApplicationsSubTab] = useState("applications");
  const [currentPage, setCurrentPage] = useState(1);
  const currentPageRef = useRef(1);
  const listRequestRef = useRef(0);
  const [viewMode, setViewMode] = useState("standard");
  const [pipelineRefreshToken, setPipelineRefreshToken] = useState(0);

  const individualCollaborations = (individualCollaborationsData?.data || []).filter(
    (invitation) => invitation.status === "PENDING"
  );

  const [filters, setFilters] = useState(() => ({
    min_followers: "",
    max_followers: "",
    min_rating: "",
    max_rating: "",
    countries: [],
    city: "",
    state: "",
    stateShort: "",
    niches: [],
    platforms: [],
    status: APPLICATIONS_LIST_STATUSES.join(","),
    excludeStatus: "HIRED",
    sort: readPersistedApplicationsSort("applications"),
  }));
  const filtersRef = useRef(filters);
  const subTabRef = useRef(applicationsSubTab);
  filtersRef.current = filters;
  subTabRef.current = applicationsSubTab;

  const appliedListFilters = useCallback((nextFilters, page, subTab) => {
    return {
      ...nextFilters,
      page,
      limit: APPLICATIONS_PAGE_LIMIT,
      subTab,
    };
  }, []);

  const fetchIndividualCollaborations = useCallback(
    async (override = {}) => {
      const page = override.page ?? currentPageRef.current;
      const sort = override.sort ?? filtersRef.current?.sort;
      currentPageRef.current = page;
      setCurrentPage(page);
      dispatch(
        getBrandIndividualCollaborations({
          page,
          limit: APPLICATIONS_PAGE_LIMIT,
          sort,
        })
      );
    },
    [dispatch]
  );

  const requestAppliedCreators = useCallback(
    (campaignId, nextFilters, page, subTab) => {
      const requestId = ++listRequestRef.current;
      currentPageRef.current = page;
      setCurrentPage(page);
      return dispatch(
        getAppliedCreators({
          campaignId,
          filters: appliedListFilters(nextFilters, page, subTab),
          requestId,
        })
      );
    },
    [dispatch, appliedListFilters]
  );

  useEffect(() => {
    if (
      campaignsLoading ||
      campaignsSuccess ||
      campaignsError ||
      hasRequestedBrandCampaignsRef.current
    ) {
      return;
    }
    hasRequestedBrandCampaignsRef.current = true;
    dispatch(getAllBrandCampaigns());
  }, [dispatch, campaignsLoading, campaignsSuccess, campaignsError]);

  useEffect(() => {
    if (selectedCampaignId !== lastRestoredCampaignIdRef.current) {
      hasRestoredFromContext.current = false;
    }
  }, [selectedCampaignId]);

  useEffect(() => {
    if (
      campaignsSuccess &&
      campaignsData?.data &&
      selectedCampaignId &&
      !hasRestoredFromContext.current
    ) {
      const brandUserId = getUser()?.id;
      const campaigns = filterCampaignsOwnedByBrand(
        Array.isArray(campaignsData.data) ? campaignsData.data : [],
        brandUserId
      );
      const restoredCampaign = campaigns.find((c) => c.id === selectedCampaignId);
      if (restoredCampaign) {
        setSelectedCampaign(restoredCampaign);
        hasRestoredFromContext.current = true;
        lastRestoredCampaignIdRef.current = selectedCampaignId;

        if (restoredCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
          fetchIndividualCollaborations();
        } else {
          requestAppliedCreators(restoredCampaign.id, filters, 1, subTabRef.current);
        }
      } else {
        // Stale selectedCampaignId from another account — clear it.
        hasRestoredFromContext.current = true;
        lastRestoredCampaignIdRef.current = selectedCampaignId;
        dispatch(setSelectedCampaignContext({ campaignId: null, collaborationType: null }));
      }
    } else if (!selectedCampaignId) {
      lastRestoredCampaignIdRef.current = null;
      hasRestoredFromContext.current = false;
    }
  }, [
    campaignsSuccess,
    campaignsData,
    selectedCampaignId,
    dispatch,
    filters,
    fetchIndividualCollaborations,
  ]);

  const handleCampaignSelect = (campaign) => {
    setSelectedCreator(null);
    autoSelectedForCampaignRef.current = null;
    setSelectedCampaign(campaign);

    if (campaign) {
      dispatch(
        setSelectedCampaignContext({
          campaignId: campaign.id,
          collaborationType: campaign.collaboration_type || null,
        })
      );
    } else {
      dispatch(setSelectedCampaignContext({ campaignId: null, collaborationType: null }));
    }

    if (campaign) {
      if (campaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
        fetchIndividualCollaborations();
      } else {
        requestAppliedCreators(campaign.id, filtersRef.current, 1, subTabRef.current);
      }
    }
  };

  useEffect(() => {
    if (
      selectedCampaign &&
      selectedCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR &&
      !individualCollaborationsLoading &&
      individualCollaborations.length > 0 &&
      !selectedCreator &&
      autoSelectedForCampaignRef.current !== selectedCampaign.id
    ) {
      const matchingCollaborations = individualCollaborations.filter(
        (invitation) => (invitation.campaign_id || invitation.campaign?.id) === selectedCampaign.id
      );

      const firstCreator = (
        matchingCollaborations.length > 0 ? matchingCollaborations : individualCollaborations
      ).map((invitation) => ({
        ...invitation,
        creator: invitation.creator,
        campaign_id: invitation.campaign_id || invitation.campaign?.id || null,
        campaign: invitation.campaign,
        applied_at: invitation.created_at,
        status: invitation.status || "PENDING",
      }))[0];

      if (firstCreator && firstCreator.creator) {
        setSelectedCreator(firstCreator);
        autoSelectedForCampaignRef.current = selectedCampaign.id;
      }
    }
  }, [
    selectedCampaign?.id,
    selectedCampaign?.collaboration_type,
    individualCollaborations.length,
    individualCollaborationsLoading,
    selectedCreator,
  ]);

  const handleCreatorSelect = useCallback((creator) => {
    setSelectedCreator(creator);
  }, []);

  const handleClearCreator = useCallback(() => {
    setSelectedCreator(null);
  }, []);

  useEffect(() => {
    if (!selectedCreator && viewMode !== "board") {
      setMobilePane("list");
    }
  }, [selectedCreator, viewMode]);

  const handleCreatorSelectWithPane = useCallback(
    (creator) => {
      handleCreatorSelect(creator);
      if (isMobileViewport() && viewMode !== "board") {
        setMobilePane("detail");
      }
    },
    [handleCreatorSelect, viewMode]
  );

  const backToApplicationList = useCallback(() => {
    handleClearCreator();
    setMobilePane("list");
  }, [handleClearCreator]);

  const handleHireClick = () => {
    if (!selectedCreator || !selectedCampaign) return;
    setHireCreatorData(selectedCreator);
    setSelectedCampaignForHire(selectedCampaign);
    setHireDemoMessage("");
    setHireModalOpen(true);
  };

  const handleSendOffer = async (contractData) => {
    if (isDemoCampaign(selectedCampaign) || isDemoCampaign(selectedCampaignForHire)) {
      setHireDemoMessage(DEMO_MUTATION_MESSAGES.sendOffer);
      return { demoBlocked: true, message: DEMO_MUTATION_MESSAGES.sendOffer };
    }

    const isIndividual =
      selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR ||
      (!selectedCampaign && selectedCreator?.campaign_id);

    const campaignId = isIndividual
      ? selectedCreator?.campaign_id || selectedCreator?.campaign?.id
      : selectedCampaign?.id;

    const contractPayload = {
      ...(campaignId ? { campaignId } : {}),
      creatorId: selectedCreator.creator?.id || selectedCreator.id,
      brandId:
        selectedCampaign?.created_by?.id ||
        selectedCampaign?.brand?.id ||
        selectedCreator?.brand?.id,
      startDate: contractData.startDate,
      completionDeadline: contractData.completionDeadline,
      firstDraftDeadline: contractData.firstDraftDeadline || undefined,
      contentFormat: contractData.contentFormat,
      revisionsLimit: contractData.revisionsLimit,
      compensationType: contractData.compensationType?.toUpperCase(),
      totalCompensation: contractData.totalCompensation
        ? parseFloat(contractData.totalCompensation)
        : undefined,
      productPrice: contractData.productPrice ? parseFloat(contractData.productPrice) : undefined,
      usageRights: toApiUsageRights(contractData.usageRights),
      exclusivityClause: toApiExclusivity(contractData.exclusivityClause),
      customerDiscountPercent:
        contractData.customerDiscountPercent !== undefined &&
        contractData.customerDiscountPercent !== null &&
        contractData.customerDiscountPercent !== ""
          ? parseFloat(contractData.customerDiscountPercent)
          : undefined,
      hashtags: contractData.hashtags,
      mentions: contractData.mentions,
      inPersonRequired: contractData.inPersonRequired,
      eligibleCountry: contractData.eligibleCountry,
      eligibleCity: contractData.eligibleCity,
      ageRange: contractData.ageRange,
      gender: contractData.gender,
      language: contractData.language,
      ...(isIndividual && contractData.campaignType
        ? { campaignType: contractData.campaignType }
        : {}),
      ...(isIndividual && contractData.contentGuidelines
        ? { contentGuidelines: contractData.contentGuidelines }
        : {}),
      ...(() => {
        const additionalClauses = (contractData.additionalClauses || [])
          .map((clause) => ({
            title: clause?.title?.trim() || "",
            body: clause?.body?.trim() || "",
          }))
          .filter((clause) => clause.title && clause.body);
        if (!additionalClauses.length) return {};
        return {
          additionalClauses,
          additionalClauseTitle: additionalClauses[0].title,
          additionalClauseBody: additionalClauses[0].body,
        };
      })(),
    };

    const createResult = await dispatch(createContract(contractPayload)).unwrap();
    if (createResult.success) {
      await dispatch(sendContract(createResult.data.id)).unwrap();
      setHireModalOpen(false);
      setHireCreatorData(null);
      setSelectedCampaignForHire(null);
    }
  };

  const handleRejectClick = () => {
    setRejectDemoMessage("");
    setShowRejectConfirmation(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedCampaign || !selectedCreator) {
      setShowRejectConfirmation(false);
      return;
    }

    if (isDemoCampaign(selectedCampaign)) {
      setRejectDemoMessage(DEMO_MUTATION_MESSAGES.reject);
      return;
    }

    const isIndividual =
      selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

    if (isIndividual) {
      const invitationId = selectedCreator.id;
      if (!invitationId) {
        setShowRejectConfirmation(false);
        return;
      }
      await dispatch(rejectInvitation(invitationId));
      setSelectedCreator(null);
      fetchIndividualCollaborations();
    } else {
      const creatorUserId = selectedCreator.creator?.id || selectedCreator.id;
      dispatch(rejectCreator({ campaignId: selectedCampaign.id, creatorId: creatorUserId }));
    }
    setShowRejectConfirmation(false);
  };

  const refetchAppliedCreatorsWithFilters = useCallback(
    (nextFilters, page = 1) => {
      if (
        selectedCampaign &&
        selectedCampaign.collaboration_type !== COLLABORATION_TYPE.INDIVIDUAL_CREATOR
      ) {
        requestAppliedCreators(
          selectedCampaign.id,
          nextFilters,
          page,
          subTabRef.current
        );
      }
    },
    [requestAppliedCreators, selectedCampaign]
  );

  const handleFilterChange = (filterName, value) => {
    const newFilters = ensureAppliedCreatorsUiFilters({ ...filters, [filterName]: value });
    setFilters(newFilters);
    filtersRef.current = newFilters;
    const isIndividual =
      selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;
    if (filterName === "sort" && !isIndividual) {
      persistApplicationsSort(applicationsSubTab, value);
    }
    if (isIndividual) {
      fetchIndividualCollaborations({ page: 1, sort: newFilters.sort });
      return;
    }
    refetchAppliedCreatorsWithFilters(newFilters);
  };

  const handleFiltersReplace = useCallback(
    (nextFilters) => {
      const newFilters = ensureAppliedCreatorsUiFilters({ ...filters, ...nextFilters });
      setFilters(newFilters);
      filtersRef.current = newFilters;
      const isIndividual =
        selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;
      if (nextFilters.sort && !isIndividual) {
        persistApplicationsSort(applicationsSubTab, nextFilters.sort);
      }
      if (isIndividual) {
        fetchIndividualCollaborations({ page: 1, sort: newFilters.sort });
        return;
      }
      refetchAppliedCreatorsWithFilters(newFilters);
    },
    [filters, refetchAppliedCreatorsWithFilters, applicationsSubTab, selectedCampaign, fetchIndividualCollaborations]
  );

  const handlePageChange = useCallback(
    (page) => {
      const nextPage = Number(page);
      if (!Number.isFinite(nextPage) || nextPage < 1 || nextPage === currentPageRef.current) return;
      if (!selectedCampaign) return;
      if (selectedCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
        fetchIndividualCollaborations({ page: nextPage });
        return;
      }
      requestAppliedCreators(selectedCampaign.id, filtersRef.current, nextPage, subTabRef.current);
    },
    [selectedCampaign, fetchIndividualCollaborations, requestAppliedCreators]
  );

  const handleApplicationsSubTabChange = useCallback(
    (nextSubTab) => {
      if (nextSubTab === applicationsSubTab) return;

      persistApplicationsSort(applicationsSubTab, filters.sort);
      const nextSort = readPersistedApplicationsSort(nextSubTab);
      const nextFilters = ensureAppliedCreatorsUiFilters({ ...filters, sort: nextSort });

      setApplicationsSubTab(nextSubTab);
      setSelectedCreator(null);
      autoSelectedForCampaignRef.current = null;
      setFilters(nextFilters);
      if (
        selectedCampaign &&
        selectedCampaign.collaboration_type !== COLLABORATION_TYPE.INDIVIDUAL_CREATOR
      ) {
        requestAppliedCreators(selectedCampaign.id, nextFilters, 1, nextSubTab);
      }
    },
    [applicationsSubTab, filters, requestAppliedCreators, selectedCampaign]
  );

  const clearFilters = () => {
    const isIndividual =
      selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;
    const defaultSort = isIndividual
      ? APPLICATIONS_SUB_TAB_DEFAULT_SORT.negotiations
      : APPLICATIONS_SUB_TAB_DEFAULT_SORT[applicationsSubTab] || "newest";
    const clearedFilters = ensureAppliedCreatorsUiFilters({
      min_followers: "",
      max_followers: "",
      min_rating: "",
      max_rating: "",
      countries: [],
      city: "",
      state: "",
      stateShort: "",
      niches: [],
      platforms: [],
      status: APPLICATIONS_LIST_STATUSES.join(","),
      excludeStatus: "HIRED",
      sort: defaultSort,
    });
    if (!isIndividual) {
      persistApplicationsSort(applicationsSubTab, defaultSort);
    }
    setFilters(clearedFilters);
    if (
      selectedCampaign &&
      selectedCampaign.collaboration_type !== COLLABORATION_TYPE.INDIVIDUAL_CREATOR
    ) {
      requestAppliedCreators(selectedCampaign.id, clearedFilters, 1, applicationsSubTab);
    } else if (isIndividual) {
      filtersRef.current = clearedFilters;
      fetchIndividualCollaborations({ page: 1, sort: defaultSort });
    }
  };

  useEffect(() => {
    if (rejectSuccess && selectedCampaign) {
      autoSelectedForCampaignRef.current = null;
      setSelectedCreator(null);

      if (selectedCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
        fetchIndividualCollaborations();
      } else {
        requestAppliedCreators(selectedCampaign.id, filters, currentPageRef.current, subTabRef.current);
      }
    }
  }, [rejectSuccess, selectedCampaign, dispatch, filters, fetchIndividualCollaborations]);

  useEffect(() => {
    if (createContractSuccess && sendContractSuccess) {
      autoSelectedForCampaignRef.current = null;
      setSelectedCreator(null);

      if (selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
        fetchIndividualCollaborations();
      } else if (selectedCampaign) {
        requestAppliedCreators(selectedCampaign.id, filters, currentPageRef.current, subTabRef.current);
      }
    }
  }, [
    createContractSuccess,
    sendContractSuccess,
    selectedCampaign,
    dispatch,
    filters,
    fetchIndividualCollaborations,
  ]);

  useEffect(() => {
    if (rejectInvitationSuccess && selectedCampaign) {
      if (selectedCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR) {
        autoSelectedForCampaignRef.current = null;
        setSelectedCreator(null);
        fetchIndividualCollaborations();
      }
    }
  }, [rejectInvitationSuccess, selectedCampaign, fetchIndividualCollaborations]);

  useEffect(() => {
    if (
      reinstateInvitationSuccess &&
      selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR
    ) {
      autoSelectedForCampaignRef.current = null;
      setSelectedCreator(null);
      fetchIndividualCollaborations();
    }
  }, [reinstateInvitationSuccess, selectedCampaign, fetchIndividualCollaborations]);

  const getCampaignId = () => {
    if (selectedCampaign?.id) {
      return selectedCampaign.id;
    }
    if (selectedCreator?.campaign_id) {
      return selectedCreator.campaign_id;
    }
    if (selectedCreator?.campaign?.id) {
      return selectedCreator.campaign.id;
    }
    return null;
  };

  const getCreatorId = () => {
    return selectedCreator?.creator?.id || selectedCreator?.id || null;
  };

  const isSelectedCreatorForCurrentCampaign = useCallback(() => {
    if (!selectedCreator || !selectedCampaign) return false;

    const creatorCampaignId = selectedCreator.campaign_id || selectedCreator.campaign?.id || null;
    const isIndividual =
      selectedCampaign.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

    if (isIndividual) {
      return (
        Boolean(selectedCreator.creator) &&
        (!creatorCampaignId || creatorCampaignId === selectedCampaign.id)
      );
    }

    if (creatorCampaignId && creatorCampaignId !== selectedCampaign.id) {
      return false;
    }

    return !selectedCreator.creator || Boolean(selectedCreator.creator);
  }, [selectedCreator, selectedCampaign]);

  useEffect(() => {
    if (viewMode === "board") return;
    if (!selectedCreator || !selectedCampaign) return;
    if (!isSelectedCreatorForCurrentCampaign()) {
      setSelectedCreator(null);
      autoSelectedForCampaignRef.current = null;
    }
  }, [selectedCreator, selectedCampaign, isSelectedCreatorForCurrentCampaign, viewMode]);

  const initialMessagePayload = useMemo(() => {
    if (!selectedCreator || !selectedCampaign || !isSelectedCreatorForCurrentCampaign()) {
      return null;
    }

    return buildAppliedCreatorThreadInitialMessages({
      pitch: selectedCreator?.pitch,
      custom_message: selectedCreator?.custom_message,
      campaignId: selectedCampaign.id,
      creatorId: selectedCreator?.creator?.id || selectedCreator?.id || null,
    });
  }, [selectedCreator, selectedCampaign, isSelectedCreatorForCurrentCampaign]);

  const handleMessageSent = useCallback(() => {
    if (!selectedCampaign?.id) return;

    refreshBrandPipelineData(dispatch, {
      campaignId: selectedCampaign.id,
      collaborationType: selectedCampaign.collaboration_type,
      isMultiCreator,
      applicationsFilters: appliedListFilters(filters, currentPage, applicationsSubTab),
      individualPage: currentPage,
      individualLimit: APPLICATIONS_PAGE_LIMIT,
      individualSort: filters.sort,
      includeApplications: true,
      includeActive: false,
      includeBoard: viewMode === "board",
      silent: true,
    });
    setPipelineRefreshToken((token) => token + 1);
  }, [dispatch, selectedCampaign, isMultiCreator, filters, viewMode, currentPage, applicationsSubTab]);

  const handleOpenBoard = useCallback(() => {
    setViewMode("board");
    setSelectedCreator(null);
    setMobilePane("list");
    if (selectedCampaign?.id) {
      autoSelectedForCampaignRef.current = selectedCampaign.id;
    } else {
      autoSelectedForCampaignRef.current = "individual";
    }
  }, [selectedCampaign?.id]);

  const handleCloseBoard = useCallback(() => {
    setViewMode("standard");
    autoSelectedForCampaignRef.current = null;
  }, []);

  const messageThreadHook = useMessageThread(
    getCreatorId(),
    getCampaignId(),
    handleMessageSent,
    initialMessagePayload,
    selectedCreator?.creator || selectedCreator
  );

  const handleMessageClick = () => {
    const currentCampaignId = getCampaignId();

    if (!currentCampaignId) {
      return;
    }

    messageThreadHook.openMessageModal(currentCampaignId);
  };

  const creator = {
    id: selectedCreator?.creator?.id || selectedCreator?.id,
    name: selectedCreator?.creator
      ? `${selectedCreator.creator.first_name || ""} ${selectedCreator.creator.last_name || ""}`.trim()
      : selectedCreator?.name || "",
    avatar:
      selectedCreator?.creator?.creator_profile?.profile_photo_url ||
      selectedCreator?.profileImage ||
      avatar,
    isOnline: true,
  };

  const enrichedMultiCreators = useMemo(() => {
    if (
      selectedCampaign?.id &&
      appliedCreatorsCampaignId &&
      appliedCreatorsCampaignId !== selectedCampaign.id
    ) {
      return [];
    }
    const rows = Array.isArray(appliedCreatorsData?.data) ? appliedCreatorsData.data : [];
    return rows.map(applyLivePipelineUrgency);
  }, [appliedCreatorsData?.data, selectedCampaign?.id, appliedCreatorsCampaignId]);

  const individualCreators = individualCollaborations.map((invitation) => ({
    ...invitation,
    creator: invitation.creator,
    campaign_id: invitation.campaign_id || invitation.campaign?.id || null,
    campaign: invitation.campaign,
    applied_at: invitation.created_at,
    status: invitation.status || "PENDING",
  }));

  const isIndividualCreator =
    !selectedCampaign ||
    selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

  const subTabCounts = useMemo(() => {
    if (appliedCreatorsPagination) {
      return {
        applications: appliedCreatorsPagination.applicationsCount ?? 0,
        negotiations: appliedCreatorsPagination.negotiationsCount ?? 0,
      };
    }
    const split = splitCreatorsByApplicationsSubTab(enrichedMultiCreators);
    return {
      applications: split.applications.length,
      negotiations: split.negotiations.length,
    };
  }, [appliedCreatorsPagination, enrichedMultiCreators]);

  const displayCreators = useMemo(() => {
    if (isIndividualCreator) {
      return individualCreators;
    }
    return enrichedMultiCreators.filter((creator) =>
      creatorBelongsToApplicationsSubTab(creator, applicationsSubTab)
    );
  }, [isIndividualCreator, individualCreators, enrichedMultiCreators, applicationsSubTab]);

  const creatorsTotal = isIndividualCreator
    ? (individualCollaborationsPagination?.total ?? displayCreators.length)
    : (appliedCreatorsPagination?.total ?? displayCreators.length);
  const creatorsPageLimit = APPLICATIONS_PAGE_LIMIT;
  const hasNextCreatorsPage = currentPage * creatorsPageLimit < creatorsTotal;

  useEffect(() => {
    if (viewMode === "board") return;
    if (isIndividualCreator || !selectedCreator) return;
    if (!creatorBelongsToApplicationsSubTab(selectedCreator, applicationsSubTab)) {
      setSelectedCreator(null);
      autoSelectedForCampaignRef.current = null;
    }
  }, [isIndividualCreator, selectedCreator, applicationsSubTab, viewMode]);

  useEffect(() => {
    if (viewMode === "board") return;
    if (
      selectedCampaign &&
      selectedCampaign.collaboration_type !== COLLABORATION_TYPE.INDIVIDUAL_CREATOR &&
      appliedCreatorsSuccess &&
      enrichedMultiCreators.length > 0 &&
      !selectedCreator &&
      autoSelectedForCampaignRef.current !== selectedCampaign.id
    ) {
      const firstInSubTab = enrichedMultiCreators.find((creator) =>
        creatorBelongsToApplicationsSubTab(creator, applicationsSubTab)
      );
      if (firstInSubTab) {
        setSelectedCreator(firstInSubTab);
        autoSelectedForCampaignRef.current = selectedCampaign.id;
      }
    }
  }, [
    appliedCreatorsSuccess,
    enrichedMultiCreators,
    selectedCampaign,
    selectedCreator,
    applicationsSubTab,
    viewMode,
  ]);

  useEffect(() => {
    if (viewMode === "board") return;
    if (
      !selectedCampaign &&
      !individualCollaborationsLoading &&
      individualCreators.length > 0 &&
      !selectedCreator
    ) {
      const campaignKey = "individual";
      if (autoSelectedForCampaignRef.current !== campaignKey) {
        setSelectedCreator(individualCreators[0]);
        autoSelectedForCampaignRef.current = campaignKey;
      }
    }
  }, [
    selectedCampaign,
    individualCreators.length,
    individualCollaborationsLoading,
    selectedCreator,
    viewMode,
  ]);

  const user = getUser();
  const previousMessagesCountRef = useRef({});
  const lastRefreshTimeRef = useRef(0);

  useEffect(() => {
    if (user?.role !== "BRAND") return;
    if (!selectedCampaign) return;

    const now = Date.now();
    const minTimeBetweenRefreshes = 5000;

    let shouldRefresh = false;
    Object.keys(allMessages || {}).forEach((conversationId) => {
      const messages = allMessages[conversationId] || [];
      const previousCount = previousMessagesCountRef.current[conversationId] || 0;

      if (messages.length > previousCount && previousCount > 0) {
        const latestMessage = messages[messages.length - 1];
        const senderId = latestMessage?.sender?.id || latestMessage?.sender_id;
        if (latestMessage && latestMessage.sender?.role === "CREATOR" && senderId !== user?.id) {
          if (now - lastRefreshTimeRef.current > minTimeBetweenRefreshes) {
            shouldRefresh = true;
          }
        }
      }

      previousMessagesCountRef.current[conversationId] = messages.length;
    });
    if (shouldRefresh) {
      lastRefreshTimeRef.current = now;
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
      refreshTimeoutRef.current = setTimeout(() => {
        refreshBrandPipelineData(dispatch, {
          campaignId: selectedCampaign?.id,
          collaborationType: selectedCampaign?.collaboration_type,
          isMultiCreator,
          applicationsFilters: appliedListFilters(filters, currentPage, applicationsSubTab),
          individualPage: currentPage,
          individualLimit: APPLICATIONS_PAGE_LIMIT,
          individualSort: filters.sort,
          includeApplications: true,
          includeActive: false,
          includeBoard: viewMode === "board",
          silent: true,
        });
      }, 1000);
    }

    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [allMessages, selectedCampaign, dispatch, user, filters, isMultiCreator, currentPage, applicationsSubTab]);

  usePipelineBackgroundRefresh({
    enabled: Boolean(selectedCampaign?.id),
    campaignId: selectedCampaign?.id,
    collaborationType: selectedCampaign?.collaboration_type,
    isMultiCreator,
          applicationsFilters: appliedListFilters(filters, currentPage, applicationsSubTab),
          individualPage: currentPage,
          individualLimit: APPLICATIONS_PAGE_LIMIT,
          individualSort: filters.sort,
    includeApplications: true,
    includeActive: false,
    includeBoard: viewMode === "board",
  });

  const isIndividualCreatorMode =
    !selectedCampaign ||
    selectedCampaign?.collaboration_type === COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

  const isMultiCreatorCampaign =
    selectedCampaign?.collaboration_type !== COLLABORATION_TYPE.INDIVIDUAL_CREATOR;

  const isAppliedCreatorsStale =
    Boolean(selectedCampaign?.id) &&
    isMultiCreatorCampaign &&
    appliedCreatorsCampaignId != null &&
    appliedCreatorsCampaignId !== selectedCampaign.id;

  const isFetchingAppliedCreators =
    Boolean(selectedCampaign?.id) &&
    isMultiCreatorCampaign &&
    (appliedCreatorsLoading || isAppliedCreatorsStale);

  const isAwaitingAutoSelect =
    Boolean(selectedCampaign?.id) &&
    isMultiCreatorCampaign &&
    !selectedCreator &&
    displayCreators.length > 0 &&
    autoSelectedForCampaignRef.current !== selectedCampaign.id;

  const rightPaneState = (() => {
    if (viewMode === "board" && selectedCreator) {
      return { type: "content", isIndividualCreator: isIndividualCreatorMode };
    }

    if (
      campaignsLoading ||
      individualCollaborationsLoading ||
      isFetchingAppliedCreators ||
      isAwaitingAutoSelect
    ) {
      return { type: "loading" };
    }

    if (!selectedCampaign && !selectedCreator) {
      return {
        type: "notFound",
        title: "No Campaign Selected",
        description: "Select a campaign to view details.",
      };
    }

    if (!selectedCampaign && displayCreators.length === 0) {
      return {
        type: "notFound",
        title: "No Creators Found",
        description: "No individual collaborations found.",
      };
    }

    if (selectedCampaign && displayCreators.length === 0) {
      return {
        type: "notFound",
        title: "No Creators Found",
        description: "No creators have applied to this campaign yet.",
      };
    }

    if (!selectedCreator) {
      return {
        type: "notFound",
        title: "No Creator Selected",
        description: "Select a creator to view details.",
      };
    }

    return { type: "content", isIndividualCreator: isIndividualCreatorMode };
  })();

  return {
    appliedCreatorsData,
    appliedCreatorsLoading,
    individualCollaborationsLoading,
    isLoading: campaignsLoading,
    campaignsError,
    selectedCampaign,
    selectedCreator,
    applicationsSubTab,
    subTabCounts,
    handleApplicationsSubTabChange,
    hireModalOpen,
    setHireModalOpen,
    hireDemoMessage,
    hireCreatorData,
    selectedCampaignForHire,
    showRejectConfirmation,
    setShowRejectConfirmation,
    rejectDemoMessage,
    createContractLoading,
    sendContractLoading,
    createContractSuccess,
    sendContractSuccess,
    createContractError,
    sendContractError,
    filters,
    creators: displayCreators,
    currentPage,
    creatorsTotal,
    creatorsPageLimit,
    hasNextCreatorsPage,
    handlePageChange,
    creator,
    messageThreadHook,
    rightPaneState,
    handleCampaignSelect,
    handleCreatorSelect,
    handleCreatorSelectWithPane,
    handleClearCreator,
    mobilePane,
    backToApplicationList,
    handleHireClick,
    handleSendOffer,
    handleRejectClick,
    handleConfirmReject,
    handleFilterChange,
    handleFiltersReplace,
    clearFilters,
    handleMessageClick,
    fetchIndividualCollaborations,
    handleOpenBoard,
    handleCloseBoard,
    viewMode,
    pipelineRefreshToken,
  };
}

export default useBrandApplications;
