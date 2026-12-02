const sameId = (left, right) => left && right && String(left) === String(right);

export function conversationUnreadCount(conversation, userId) {
  if (!conversation || !userId) return 0;

  const brandId = conversation.brand?.id || conversation.brand_id;
  const creatorId = conversation.creator?.id || conversation.creator_id;

  if (sameId(brandId, userId)) {
    return Number(conversation.brand_unread_count) || 0;
  }

  if (sameId(creatorId, userId)) {
    return Number(conversation.creator_unread_count) || 0;
  }

  return 0;
}

export function findUnreadCount(conversations, { campaignId, counterpartId, userId } = {}) {
  if (!campaignId || !userId) return 0;

  return (conversations || []).reduce((total, conversation) => {
    const conversationCampaignId = conversation.campaign?.id || conversation.campaign_id;
    if (!sameId(conversationCampaignId, campaignId)) return total;

    if (counterpartId) {
      const brandId = conversation.brand?.id || conversation.brand_id;
      const creatorId = conversation.creator?.id || conversation.creator_id;
      if (!sameId(brandId, counterpartId) && !sameId(creatorId, counterpartId)) return total;
    }

    return total + conversationUnreadCount(conversation, userId);
  }, 0);
}
