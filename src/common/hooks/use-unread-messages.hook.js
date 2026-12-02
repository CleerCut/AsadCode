import { findUnreadCount } from "@/common/utils/unread-message.util";
import { getUser } from "@/common/utils/users.util";
import { getUserConversations } from "@/provider/features/chat/chat.slice";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

export default function useUnreadMessages({ campaignId, counterpartId } = {}) {
  const dispatch = useDispatch();
  const user = getUser();
  const conversations = useSelector((state) => state.chat?.conversations || []);
  const conversationsState = useSelector((state) => state.chat?.getUserConversations || {});

  useEffect(() => {
    if (!user?.id || conversationsState.isLoading || conversationsState.isSuccess) return;
    dispatch(getUserConversations());
  }, [dispatch, user?.id, conversationsState.isLoading, conversationsState.isSuccess]);

  return findUnreadCount(conversations, {
    campaignId,
    counterpartId,
    userId: user?.id,
  });
}
