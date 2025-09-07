import { Dayjs } from "dayjs"

export type SendState = "TO_SEND" |"SENT" |"RECEIVED" |"READ"

export type MessageType = "TEXT" | "AUDIO" | "VIDEO" | "PICTURE"

export interface Message {
  publicId?: string,
  sendDate?: Dayjs,
  state?: SendState,

  type: MessageType,
  textContent: string,
  mediaContent?: File,
  mimeType?: string,
  
  conversationId: string,
  senderId?: string
}

export interface MessagesMarkedAsRead {
  nbMessagesUpdated: number,
  conversationPublicId: string
}