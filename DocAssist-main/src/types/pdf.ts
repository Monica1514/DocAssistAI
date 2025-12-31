export interface TOCItem {
  id: string;
  title: string;
  page: number;
  pages: number[]; // All pages where this heading appears
  level: number;
  children?: TOCItem[];
}

export interface SearchResult {
  page: number;
  text: string;
  matchIndex: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pageReferences?: number[];
  timestamp: Date;
}

export interface PDFDocument {
  id: string;
  name: string;
  file: File;
  numPages: number;
  toc: TOCItem[];
}
