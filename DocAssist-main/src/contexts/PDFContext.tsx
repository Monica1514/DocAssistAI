import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { PDFDocument, TOCItem, SearchResult, ChatMessage } from '@/types/pdf';

const DEFAULT_PDF_URL = '/documents/default.pdf';

interface PDFContextType {
  document: PDFDocument | null;
  setDocument: (doc: PDFDocument | null) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  totalPages: number;
  setTotalPages: (pages: number) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  setSearchResults: (results: SearchResult[]) => void;
  toc: TOCItem[];
  setToc: (toc: TOCItem[]) => void;
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChatMessages: () => void;
  newChat: () => void;
  userMemory: Record<string, string>;
  setUserMemory: (key: string, value: string) => void;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  goToPage: (page: number) => void;
  refreshDocument: () => void;
  activeFileUri: string | null;
  setActiveFileUri: (uri: string | null) => void;
}

const PDFContext = createContext<PDFContextType | undefined>(undefined);

export function PDFProvider({ children }: { children: React.ReactNode }) {
  const [document, setDocument] = useState<PDFDocument | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  // DEFAULT ZOOM FIXED TO 80%
  const [zoom, setZoom] = useState(80);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [toc, setToc] = useState<TOCItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userMemory, setUserMemoryState] = useState<Record<string, string>>({});
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeFileUri, setActiveFileUri] = useState<string | null>(null);

  // Load default PDF on mount
  useEffect(() => {
    const loadDefaultPDF = async () => {
      try {
        const response = await fetch(DEFAULT_PDF_URL);
        if (response.ok) {
          const blob = await response.blob();
          const file = new File([blob], 'default.pdf', { type: 'application/pdf' });
          setDocument({
            id: 'default',
            name: 'default.pdf',
            file,
            numPages: 0,
            toc: [],
          });
        }
      } catch (error) {
        console.log('No default PDF found or error loading:', error);
      }
    };
    loadDefaultPDF();
  }, []);

  const addChatMessage = useCallback((message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    setChatMessages(prev => [...prev, {
      ...message,
      id: crypto.randomUUID(),
      timestamp: new Date(),
    }]);
  }, []);

  const clearChatMessages = useCallback(() => {
    setChatMessages([]);
  }, []);

  const newChat = useCallback(() => {
    setChatMessages([]);
    setUserMemoryState({});
  }, []);

  const setUserMemory = useCallback((key: string, value: string) => {
    setUserMemoryState(prev => ({ ...prev, [key]: value }));
  }, []);

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }, [totalPages]);

  const refreshDocument = useCallback(() => {
    if (document) {
      // Reset state and reload the document
      setCurrentPage(1);

      // RESET ZOOM ALSO TO 80% INSTEAD OF 100%
      setZoom(80);

      setSearchQuery('');
      setSearchResults([]);
      setChatMessages([]);

      // Trigger re-render by creating a new document object with same file
      setDocument({
        ...document,
        id: crypto.randomUUID(), // New ID forces re-load
      });
    }
  }, [document]);

  return (
    <PDFContext.Provider value={{
      document,
      setDocument,
      currentPage,
      setCurrentPage,
      totalPages,
      setTotalPages,
      zoom,
      setZoom,
      searchQuery,
      setSearchQuery,
      searchResults,
      setSearchResults,
      toc,
      setToc,
      chatMessages,
      setChatMessages,
      addChatMessage,
      clearChatMessages,
      newChat,
      userMemory,
      setUserMemory,
      isChatOpen,
      setIsChatOpen,
      isSidebarOpen,
      setIsSidebarOpen,
      goToPage,
      refreshDocument,
      activeFileUri,
      setActiveFileUri,
    }}>
      {children}
    </PDFContext.Provider>
  );
}

export function usePDF() {
  const context = useContext(PDFContext);
  if (context === undefined) {
    throw new Error('usePDF must be used within a PDFProvider');
  }
  return context;
}