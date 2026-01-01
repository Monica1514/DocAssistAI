import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { PDFDocument, TOCItem, SearchResult, ChatMessage } from '@/types/pdf';

const DEFAULT_PDF_URL = '/documents/default.pdf';
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3003';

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
  
  // NEW: Upload functionality
  uploadPDF: (file: File) => Promise<void>;
  deleteUserPDF: () => Promise<void>;
  isUploading: boolean;
  userPdfInfo: { fileName: string; expiresAt: string } | null;
  isUserPdfActive: boolean;
}

const PDFContext = createContext<PDFContextType | undefined>(undefined);

export function PDFProvider({ children }: { children: React.ReactNode }) {
  const [document, setDocument] = useState<PDFDocument | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(80);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [toc, setToc] = useState<TOCItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userMemory, setUserMemoryState] = useState<Record<string, string>>({});
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeFileUri, setActiveFileUri] = useState<string | null>(null);
  
  // NEW: Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [userPdfInfo, setUserPdfInfo] = useState<{ fileName: string; expiresAt: string } | null>(null);
  const [isUserPdfActive, setIsUserPdfActive] = useState(false);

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

  // Check active PDF info on mount and periodically
  useEffect(() => {
    const checkActivePDF = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/active-pdf`);
        if (response.ok) {
          const data = await response.json();
          setActiveFileUri(data.fileUri);
          setIsUserPdfActive(data.type === 'user');
          
          if (data.type === 'user') {
            setUserPdfInfo({
              fileName: data.fileName,
              expiresAt: data.expiresAt,
            });
          } else {
            setUserPdfInfo(null);
          }
        }
      } catch (error) {
        console.error('Error checking active PDF:', error);
      }
    };

    checkActivePDF();
    
    // Check every minute
    const interval = setInterval(checkActivePDF, 60000);
    return () => clearInterval(interval);
  }, []);

  // NEW: Upload PDF function
  const uploadPDF = useCallback(async (file: File) => {
    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('pdf', file);

      const response = await fetch(`${API_BASE_URL}/upload-pdf`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();

      // Update document state with uploaded file
      setDocument({
        id: crypto.randomUUID(),
        name: file.name,
        file,
        numPages: 0,
        toc: [],
      });

      // Update active file URI
      setActiveFileUri(data.fileUri);
      setIsUserPdfActive(true);
      setUserPdfInfo({
        fileName: data.fileName,
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
      });

      // Reset chat when new PDF is uploaded
      setChatMessages([]);
      setCurrentPage(1);
      setSearchQuery('');
      setSearchResults([]);

      console.log('✅ PDF uploaded successfully:', data);
    } catch (error) {
      console.error('❌ Upload error:', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  }, []);

  // NEW: Delete user PDF function
  const deleteUserPDF = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/delete-user-pdf`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete PDF');
      }

      // Reload default PDF
      const defaultResponse = await fetch(DEFAULT_PDF_URL);
      if (defaultResponse.ok) {
        const blob = await defaultResponse.blob();
        const file = new File([blob], 'default.pdf', { type: 'application/pdf' });
        setDocument({
          id: 'default',
          name: 'default.pdf',
          file,
          numPages: 0,
          toc: [],
        });
      }

      setIsUserPdfActive(false);
      setUserPdfInfo(null);
      
      // Reset state
      setChatMessages([]);
      setCurrentPage(1);
      setSearchQuery('');
      setSearchResults([]);

      console.log('✅ User PDF deleted, switched to default');
    } catch (error) {
      console.error('❌ Delete error:', error);
      throw error;
    }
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
      setCurrentPage(1);
      setZoom(80);
      setSearchQuery('');
      setSearchResults([]);
      setChatMessages([]);

      setDocument({
        ...document,
        id: crypto.randomUUID(),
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
      
      // NEW
      uploadPDF,
      deleteUserPDF,
      isUploading,
      userPdfInfo,
      isUserPdfActive,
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