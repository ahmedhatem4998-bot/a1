export interface KBItem {
  id: string;
  question: string;
  answer: string;
  tags: string[];
}

export interface ChatLog {
  id: string;
  timestamp: number;
  userQuery: string;
  botResponse: string; // Summary or text transcription
  duration: number;
}

export interface Feedback {
  id: string;
  timestamp: number;
  chatId: string;
  rating: number; // 1-5
  comment?: string;
}

export interface ToolCallArgs {
  query: string;
}

export enum AppMode {
  CLIENT = 'CLIENT',
  ADMIN = 'ADMIN'
}