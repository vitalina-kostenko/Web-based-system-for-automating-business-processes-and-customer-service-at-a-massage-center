export {
  addMessage,
  findOrCreateConversation,
  getConversation,
  getMasterChatOptions,
  extendSupport,
  getSupportAccess,
  listConversations,
  listInbox,
  listMessages,
  markRead,
  unreadTotal,
} from "@/entities/chat/api/chat.queries";

export {
  canAccessConversation,
  masterChatAccess,
  MESSAGE_MAX,
  normalizeMessage,
  supportAccess,
  type IConversationRef,
  type ISupportAccess,
  type IViewer,
} from "@/entities/chat/lib/access.util";
