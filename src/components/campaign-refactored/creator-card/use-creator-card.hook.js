import { useMemo, useState } from "react";
import useGetplatform from "@/common/hooks/use-social-platform.hook";
import { HIDDEN_PLATFORM_KEYS } from "@/common/utils/creator-platforms.utils";
import { getPlatformProfileUrl } from "@/common/utils/platform.utils";

export const useCreatorCard = ({
  creator,
  isShortlist,
  isBulkMode = false,
  onCreatorPreview,
  onCreatorToggle,
  onSaveToShortlist,
  onRemoveFromShortlist,
  onInviteClick,
  onReinstateClick,
  onViewNotesClick,
}) => {
  const { getPlatformIcon } = useGetplatform();
  const [isUnsaving, setIsUnsaving] = useState(false);

  const handleCardClick = () => {
    if (isBulkMode) {
      onCreatorToggle?.(creator.id);
      return;
    }
    onCreatorPreview?.(creator);
  };

  const handleSelectionToggle = (e) => {
    e.stopPropagation();
    onCreatorToggle?.(creator.id);
  };

  const handleSaveClick = async (e) => {
    e.stopPropagation();
    if (isUnsaving) return;

    if (isShortlist) {
      setIsUnsaving(true);
      try {
        await onRemoveFromShortlist?.(creator.id);
      } finally {
        setIsUnsaving(false);
      }
      return;
    }

    onSaveToShortlist?.(creator);
  };

  const handleInviteClickInternal = (e) => {
    e.stopPropagation();
    onInviteClick?.(creator, e);
  };

  const handleReinstateClickInternal = (e) => {
    e.stopPropagation();
    onReinstateClick?.(creator, e);
  };

  const handleViewNotesClickInternal = (e) => {
    e.stopPropagation();
    onViewNotesClick?.(creator, e);
  };

  const handleViewProfileClick = (e) => {
    e.stopPropagation();
    window.open(`/creator-profile/${creator.id}`, "_blank", "noopener,noreferrer");
  };

  const getPlatformProfileUrlFor = (platform) => {
    const stat = creator.platformStats?.[platform];
    const username = stat?.username ?? stat?.handle ?? creator.social_links?.[platform];
    const profileUrl = stat?.profile_url ?? stat?.profileUrl;
    return getPlatformProfileUrl(platform, username, profileUrl);
  };

  const formatFollowers = (followers) => {
    if (!followers) return "0";

    const truncate = (num, decimals = 1) => {
      const factor = Math.pow(10, decimals);
      return Math.floor(num * factor) / factor;
    };

    if (followers >= 1_000_000) {
      const val = truncate(followers / 1_000_000, 1);
      return `${val}M`;
    }

    if (followers >= 1_000) {
      const val = truncate(followers / 1_000, 1);
      return `${val}K`;
    }

    return followers.toString();
  };

  /** Combined followers from all connected accounts (platformStats), fallback to creator.followers */
  const getStatFollowers = (stat) => {
    if (!stat || typeof stat !== "object") return 0;
    return (
      Number(stat.followers) ||
      Number(stat.follower_count) ||
      Number(stat.subscriber_count) ||
      Number(stat.followers_count) ||
      0
    );
  };
  const totalFollowers =
    creator.platformStats && typeof creator.platformStats === "object"
      ? Object.values(creator.platformStats).reduce((sum, stat) => sum + getStatFollowers(stat), 0)
      : 0;
  const combinedFollowers = totalFollowers > 0 ? totalFollowers : (creator.followers ?? 0);

  const getPlatformFollowers = (platform) => getStatFollowers(creator.platformStats?.[platform]);

  const displayNiches = useMemo(() => {
    const niches = Array.isArray(creator?.niches) ? creator.niches : [];
    return [...niches]
      .sort((a, b) => String(a).length - String(b).length)
      .slice(0, 3);
  }, [creator?.niches]);

  const uniquePlatforms = useMemo(() => {
    const fromStats = Object.keys(creator.platformStats || {})
      .map((platform) => String(platform).toLowerCase())
      .filter((platform) => platform && !HIDDEN_PLATFORM_KEYS.has(platform));
    if (fromStats.length > 0) {
      return Array.from(new Set(fromStats));
    }
    return Array.from(
      new Set((creator.platforms || []).map((platform) => String(platform || "").toLowerCase())),
    ).filter((platform) => platform && !HIDDEN_PLATFORM_KEYS.has(platform));
  }, [creator.platformStats, creator.platforms]);

  const hasConnectedSocialAccounts =
    creator.hasConnectedSocialAccounts ?? uniquePlatforms.length > 0;

  const showMediaKitOnCard =
    !hasConnectedSocialAccounts && Boolean(creator.mediaKitUrl);

  const mediaKitHref = creator.mediaKitUrl || null;

  return {
    getPlatformIcon,
    getPlatformProfileUrlFor,
    handleCardClick,
    handleSelectionToggle,
    handleSaveClick,
    isUnsaving,
    handleInviteClickInternal,
    handleReinstateClickInternal,
    handleViewNotesClickInternal,
    handleViewProfileClick,
    formatFollowers,
    combinedFollowers,
    getPlatformFollowers,
    displayNiches,
    uniquePlatforms,
    hasConnectedSocialAccounts,
    showMediaKitOnCard,
    mediaKitHref,
  };
};
