import { io } from "socket.io-client";
import { getAccessToken } from "@/common/utils/access-token.util";
import { getUser } from "@/common/utils/users.util";

class ChatSocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.joinedRooms = new Set(); // Track joined conversation rooms
  }

  // Initialize WebSocket connection
  connect(dispatch) {
    if (this.socket && this.isConnected) {
      return;
    }

    const user = getUser();
    const token = getAccessToken();
    if (!user || !user.id || !token) {
      return;
    }

    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000/chat";

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.setupEventListeners(dispatch);
  }

  // Setup all event listeners
  setupEventListeners(dispatch) {
    if (!this.socket) return;

    // Remove all existing listeners to prevent duplicates
    this.socket.removeAllListeners();

    // Connection events
    this.socket.on("connect", () => {
      this.isConnected = true;
    });

    this.socket.on("disconnect", () => {
      this.isConnected = false;
    });

    this.socket.on("connect_error", () => {
      this.isConnected = false;
    });

    // Online users list
    this.socket.on("online_users", (userIds) => {
      if (dispatch) {
        const { setOnlineUsers } = require("./chat.slice");
        dispatch(setOnlineUsers(userIds || []));
      }
    });

    // Message events
    this.socket.on("message_sent", (message) => {
      // Message already added via Redux thunk
    });

    this.socket.on("new_message", (message) => {
      if (dispatch) {
        // Always add the message - the Redux slice will handle duplicate prevention
        // This ensures both sender and receiver see messages in real-time
        const { addMessageFromSocket, getUserConversations } = require("./chat.slice");
        dispatch(addMessageFromSocket(message));
        dispatch(getUserConversations());
      }
    });

    this.socket.on("message_delivered", ({ messageId, deliveredAt }) => {
      if (dispatch) {
        const { updateMessageStatus } = require("./chat.slice");
        dispatch(
          updateMessageStatus({
            messageId,
            status: "DELIVERED",
            deliveredAt,
          })
        );
      }
    });

    this.socket.on("messages_seen", ({ conversationId, seenBy, seenAt }) => {
      if (dispatch) {
        const { updateConversationMessagesToSeen } = require("./chat.slice");
        dispatch(updateConversationMessagesToSeen({ conversationId, seenAt, seenBy }));
      }
    });

    // Typing events
    this.socket.on("user_typing", ({ conversationId, userId, isTyping }) => {
      if (dispatch) {
        const { setTypingUser } = require("./chat.slice");
        dispatch(setTypingUser({ conversationId, userId, isTyping }));
      }
    });

    // Online status events
    this.socket.on("user_status_changed", ({ userId, isOnline, timestamp }) => {
      if (dispatch) {
        const { addOnlineUser, removeOnlineUser } = require("./chat.slice");
        if (isOnline) {
          dispatch(addOnlineUser(userId));
        } else {
          dispatch(removeOnlineUser(userId));
        }
      }
    });

    // Error events
    this.socket.on("message_error", () => {});

    this.socket.on("mark_seen_error", () => {});

    // Notification events
    this.socket.on("new_notification", (notification) => {

      if (dispatch) {
        // Play notification sound
        const { playNotificationSound } = require("@/common/utils/notification-sound");
        playNotificationSound();

        // Show snackbar
        if (window.enqueueSnackbar) {
          window.enqueueSnackbar(notification.message || notification.title, {
            variant: "info",
            autoHideDuration: 10000,
            persist: false,
          });
        }

        // Refresh unread count
        const { getUnreadCount } = require("../notification/notification.slice");
        dispatch(getUnreadCount());
      }
    });
  }

  // Send message via WebSocket
  sendMessage(messageData, user) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit("send_message", {
      message: messageData,
      user: { id: user.id },
    });
  }

  // Mark messages as seen
  markAsSeen(conversationId, user) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit("mark_as_seen", {
      conversationId,
      user: { id: user.id },
    });
  }

  // Start typing indicator
  startTyping(conversationId, userId, receiverId) {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit("typing_start", {
      conversationId,
      userId,
      receiverId,
    });
  }

  // Stop typing indicator
  stopTyping(conversationId, userId, receiverId) {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit("typing_stop", {
      conversationId,
      userId,
      receiverId,
    });
  }

  // Join conversation room
  joinConversation(conversationId) {
    if (!this.socket || !this.isConnected) return;

    if (this.joinedRooms.has(conversationId)) {
      return;
    }

    this.socket.emit("join_conversation", { conversationId });
    this.joinedRooms.add(conversationId);
  }

  // Leave conversation room
  leaveConversation(conversationId) {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit("leave_conversation", { conversationId });
    this.joinedRooms.delete(conversationId);
  }

  // Disconnect socket
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.joinedRooms.clear(); // Clear joined rooms on disconnect
    }
  }

  // Check if connected
  isSocketConnected() {
    return this.isConnected && this.socket?.connected;
  }
}

// Create singleton instance
const chatSocketService = new ChatSocketService();

export default chatSocketService;
