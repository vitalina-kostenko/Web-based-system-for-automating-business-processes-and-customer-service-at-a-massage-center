// interface
export interface IDockConversation {
  id: string;
  title: string;
  photo: string | null;
  support: boolean;
  preview: string;
  mine: boolean;
  time: string;
  unread: number;
}
