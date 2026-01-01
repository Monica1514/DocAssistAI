// ChatPanel.tsx
// Full ChatPanel component with FIXED light mode colors
import { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  Send,
  Sparkles,
  FileText,
  ExternalLink,
  PanelRightClose,
  Plus,
  History,
  ChevronLeft,
  Check,
  ChevronDown,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePDF } from '@/contexts/PDFContext';
import { usePDFChat } from '@/hooks/usePDFChat';
import { useChatHistory } from '@/hooks/useChatHistory';
import { ChatHistory } from './ChatHistory';
import { cn } from '@/lib/utils';

export function ChatPanel() {
  const {
    isChatOpen,
    setIsChatOpen,
    chatMessages,
    addChatMessage,
    clearChatMessages,
    newChat,
    setChatMessages,
    userMemory,
    setUserMemory,
    document: pdfDoc,
    goToPage,
    activeFileUri,
  } = usePDF();

  const { sendMessage, isLoading } = usePDFChat();

  const {
    sessions,
    activeSessionId,
    createSession,
    updateSessionMessages,
    renameSession,
    deleteSession,
    selectSession,
    setActiveSessionId,
  } = useChatHistory();

  const [inputValue, setInputValue] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dynamic width for resizable chat panel
  const [chatWidth, setChatWidth] = useState(500);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStartX, setResizeStartX] = useState(0);

  // User guide modal
  const [showGuide, setShowGuide] = useState(false);

  // Check current theme
  const [isDark, setIsDark] = useState(false);
  
  useEffect(() => {
    const theme = localStorage.getItem('docassist-theme');
    setIsDark(theme === 'dark');
    
    const handleStorage = () => {
      const newTheme = localStorage.getItem('docassist-theme');
      setIsDark(newTheme === 'dark');
    };
    
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Resize handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    setResizeStartX(e.clientX);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing) return;
    const deltaX = resizeStartX - e.clientX;
    const newWidth = Math.max(320, Math.min(1000, chatWidth + deltaX));
    setChatWidth(newWidth);
    setResizeStartX(e.clientX);
  };

  const handleMouseUp = () => {
    setIsResizing(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing, chatWidth, resizeStartX]);

  // MODEL SELECTOR
  const MODEL_STORAGE_KEY = 'docassist_selected_model';
  const MODEL_LOGS_KEY = 'docassist_model_logs';
  const models = [
    { key: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { key: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
  ];
  const [selectedModel, setSelectedModel] = useState<string>(models[0].key);
  const [showModelMenu, setShowModelMenu] = useState(false);

  // Limit exceeded modal
  const [limitModal, setLimitModal] = useState<{ open: boolean; message?: string }>({ open: false });

  // MODEL LOGS
  const [modelLogs, setModelLogs] = useState<string[]>([]);
  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const entry = `${timestamp} — ${msg}`;
    setModelLogs((prev) => {
      const next = [...prev, entry];
      try {
        localStorage.setItem(MODEL_LOGS_KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
    console.log('Model activity:', entry);
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(MODEL_STORAGE_KEY);
      if (stored && models.some((m) => m.key === stored)) setSelectedModel(stored);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(MODEL_STORAGE_KEY, selectedModel);
    } catch {}
  }, [selectedModel]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MODEL_LOGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setModelLogs(parsed);
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (activeSessionId && chatMessages.length > 0) {
      updateSessionMessages(activeSessionId, chatMessages);
    }
  }, [chatMessages, activeSessionId, updateSessionMessages]);

  const extractName = (msg: string): string | null => {
    const patterns = [
      /my name is (\w+)/i,
      /i'm (\w+)/i,
      /i am (\w+)/i,
      /call me (\w+)/i,
    ];
    for (const p of patterns) {
      const match = msg.match(p);
      if (match) return match[1];
    }
    return null;
  };

  const handleNewChat = () => {
    createSession(pdfDoc?.name);
    newChat();
    setShowHistory(false);
  };

  const handleSelectSession = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      selectSession(sessionId);
      setChatMessages(session.messages);
      setShowHistory(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !pdfDoc || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue('');

    if (!activeSessionId) {
      createSession(pdfDoc?.name);
    }

    const name = extractName(userMessage);
    if (name) setUserMemory('name', name);

    addChatMessage({ role: 'user', content: userMessage });

    try {
      console.log('Sending message:', userMessage);
      addLog(`Sending question using model: ${models.find((m) => m.key === selectedModel)?.label || selectedModel}`);

      const response = await sendMessage(userMessage, selectedModel, activeFileUri);

      addChatMessage({
        role: 'assistant',
        content: response?.answer ?? 'No answer returned',
        pageReferences: response?.pageReferences ?? [],
      });
    } catch (err) {
      console.error('Send message error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      addChatMessage({
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMessage}. Please check if the API key is configured and try again.`,
      });
      addLog(`Error while sending: ${errorMessage}`);
    }
  };

  const suggestions = [
    'Explain the end-to-end Release Process.',
    'Summarize this PDF in simple terms.',
  ];

  const cleanContent = (c: string) =>
    c
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/^[-•]\s*/gm, '• ')
      .replace(/^\* /gm, '• ')
      .replace(/^- /gm, '• ');

  const cleanSpacing = (t: string): string => {
    let out = t.replace(/([a-z])([A-Z])/g, '$1 $2');

    ['Overview', 'Key Details', 'Summary', 'Conclusion'].forEach((h) => {
      const r = new RegExp(`\\s*${h}\\s*:`, 'gi');
      out = out.replace(r, `\n\n${h}:\n`);
    });

    out = out.replace(/•/g, '\n•');
    out = out.replace(/\n{3,}/g, '\n\n');
    return out.trim();
  };

  const renderMessageContent = (content: string) => {
    const cleaned = cleanSpacing(cleanContent(content));
    const parts = cleaned.split(/(\[?Page\s*\d+\]?)/gi);

    return parts.map((p, i) => {
      const m = p.match(/\[?Page\s*(\d+)\]?/i);
      if (m) {
        const page = parseInt(m[1]);
        return (
          <button
            key={i}
            onClick={() => goToPage(page)}
            className="inline-flex items-center gap-0.5 text-chat-link hover:text-chat-link-hover hover:underline font-medium"
          >
            <ExternalLink className="h-3 w-3" />
            Page {page}
          </button>
        );
      }
      return <span key={i}>{p}</span>;
    });
  };

  return (
    <>
      {!isChatOpen && (
        <Button
          onClick={() => setIsChatOpen(true)}
          className={cn(
            'fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-chat z-50 bg-chat-primary text-chat-primary-foreground hover:bg-chat-primary-hover'
          )}
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      )}

      <div
        className={cn(
          'fixed top-0 right-0 h-full bg-chat-panel shadow-chat-panel z-40 flex flex-col border-l border-chat-border rounded-l-2xl transition-all duration-300',
          isChatOpen ? 'translate-x-0' : 'translate-x-full'
        )}
        style={{ width: `${chatWidth}px` }}
      >
        <div
          className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-chat-border/50 active:bg-chat-border transition-colors z-50"
          onMouseDown={handleMouseDown}
        />

        {/* HEADER - FIXED COLORS */}
        <div className="h-14 bg-chat-header px-4 flex items-center justify-between rounded-tl-2xl flex-shrink-0">
          <div className="flex items-center gap-2 text-chat-header-foreground">
            {showHistory ? (
              <button
                onClick={() => setShowHistory(false)}
                className="p-1 hover:bg-chat-header-hover rounded-md text-chat-header-foreground"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <Sparkles className="h-5 w-5" />
            )}

            <span className="font-semibold">
              {showHistory ? 'Chat History' : showGuide ? 'User Guide' : 'DocAssist AI'}
            </span>

            {!showHistory && userMemory.name && (
              <span className="text-xs bg-chat-header-accent px-2 py-0.5 rounded-full">
                Hi, {userMemory.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {!showHistory && !showGuide && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNewChat}
                  className="h-8 px-3 text-xs text-chat-header-foreground hover:bg-chat-header-hover hover:text-chat-header-foreground"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  New Chat
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowHistory(true)}
                  className="h-8 w-8 text-chat-header-foreground hover:bg-chat-header-hover hover:text-chat-header-foreground"
                >
                  <History className="h-4 w-4" />
                </Button>
              </>
            )}

            {(showHistory || showGuide) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowHistory(false);
                  setShowGuide(false);
                }}
                className="h-8 w-8 text-chat-header-foreground hover:bg-chat-header-hover hover:text-chat-header-foreground"
              >
                <MessageCircle className="h-4 w-4" />
              </Button>
            )}

            {!showHistory && !showGuide && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowGuide(true)}
                className="h-8 w-8 text-chat-header-foreground hover:bg-chat-header-hover hover:text-chat-header-foreground"
              >
                <Info className="h-4 w-4" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsChatOpen(false)}
              className="h-8 w-8 text-chat-header-foreground hover:bg-chat-header-hover hover:text-chat-header-foreground"
            >
              <PanelRightClose className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* BODY */}
        {showHistory ? (
          <div className="flex-1 overflow-y-auto bg-chat-messages p-4 md:p-5">
            <ChatHistory
              sessions={sessions}
              activeSessionId={activeSessionId}
              onSelectSession={handleSelectSession}
              onRenameSession={renameSession}
              onDeleteSession={deleteSession}
            />
          </div>
        ) : showGuide ? (
          <div className="flex-1 overflow-y-auto bg-chat-messages p-4 md:p-5">
            <div className="space-y-6 max-w-none">
              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Supported AI Models</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-chat-title">• Gemini 2.5 Flash</h4>
                    <p className="text-sm text-chat-subtitle mt-1">Optimized for fast responses. Best for quick questions and summaries. Lower latency, suitable for interactive chat.</p>
                    <p className="text-sm text-chat-subtitle mt-1 font-medium">Requests per day: 20</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-chat-title">• Gemini 2.5 Flash Lite</h4>
                    <p className="text-sm text-chat-subtitle mt-1">Lightweight and cost-efficient. Best for simple queries and frequent usage. Slightly shorter or more concise responses.</p>
                    <p className="text-sm text-chat-subtitle mt-1 font-medium">Requests per day: 20</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Current Usage Tier</h3>
                <p className="text-sm text-chat-subtitle">Tier: Free Tier (Current)</p>
                <p className="text-sm text-chat-subtitle mt-1">Intended for evaluation and moderate usage. Subject to usage limits and rate restrictions. Suitable for testing and demo purposes.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">API Usage & Limits (Free Tier)</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• API calls per day are limited</li>
                  <li>• Requests may be rate-limited during high usage</li>
                  <li>• Responses may slow down or temporarily stop if limits are reached</li>
                </ul>
                <p className="text-sm text-chat-subtitle mt-2 font-medium">When limits are reached:</p>
                <ul className="text-sm text-chat-subtitle space-y-1 ml-4">
                  <li>• Requests may fail or return an error</li>
                  <li>• You may need to wait before making additional queries</li>
                  <li>• Exact limits depend on the selected model and provider policies</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">File API & Document Updates</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• Uploaded PDF files are processed using the File API</li>
                  <li>• File processing and indexing may take time, especially for large documents</li>
                  <li>• New uploads or file updates may take up to 48 hours to fully reflect in AI responses</li>
                  <li>• During processing, responses may be partial or outdated</li>
                  <li>• Queries may indicate missing information if the file is still being indexed</li>
                </ul>
                <p className="text-sm text-chat-subtitle mt-1 font-medium">Recommendation: Wait for the file processing window to complete before querying newly uploaded or updated documents.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">PDF Usage Rules</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• Maximum supported file size: 50MB</li>
                  <li>• Only PDF format is allowed (no images, no Word files)</li>
                  <li>• Each upload generates a new File API URI automatically</li>
                  <li>• Old fileUris are not reused for new documents</li>
                  <li>• Make sure the PDF is not password-protected or corrupted</li>
                  <li>• Upload times may vary depending on your internet speed</li>
                </ul>
              </div>    
              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">How AI Responses Work</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• AI answers are generated only from the uploaded PDF(s)</li>
                  <li>• External knowledge or internet data is not used</li>
                  <li>• If information is not present in the document, the AI may return an incomplete answer or indicate that the information is not available</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Best Practices for Optimal Results</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• Ask clear and specific questions</li>
                  <li>• Refer to sections, topics, or keywords from the PDF</li>
                  <li>• Avoid repeatedly asking the same question</li>
                  <li>• Use summaries for large documents</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Common Limitations</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• Large or complex PDFs may take longer to process</li>
                  <li>• Very long conversations may be truncated</li>
                  <li>• AI responses may occasionally miss contextual details</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Error Handling & Recovery</h3>
                <p className="text-sm text-chat-subtitle mb-2">You may encounter:</p>
                <ul className="text-sm text-chat-subtitle space-y-1 ml-4">
                  <li>• Rate limit errors</li>
                  <li>• Temporary service unavailability</li>
                  <li>• Empty or partial responses</li>
                </ul>
                <p className="text-sm text-chat-subtitle mt-2 font-medium">Recommended actions:</p>
                <ul className="text-sm text-chat-subtitle space-y-1 ml-4">
                  <li>• Retry after some time</li>
                  <li>• Switch to a lighter model</li>
                  <li>• Reduce query frequency</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-chat-title">Data & Privacy</h3>
                <ul className="text-sm text-chat-subtitle space-y-1">
                  <li>• Uploaded documents are processed securely</li>
                  <li>• No document content is shared externally</li>
                  <li>• Data handling follows platform security guidelines</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* MESSAGES */}
            <div className="flex-1 overflow-y-auto bg-chat-messages p-4 md:p-5 space-y-4 md:space-y-5 min-h-0">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <div className="w-14 h-14 rounded-2xl bg-chat-icon-bg flex items-center justify-center mb-4">
                    <FileText className="h-7 w-7 text-chat-icon" />
                  </div>
                  <h3 className="font-semibold mb-2">Ask about your document</h3>
                  <p className="text-sm text-chat-subtitle mb-6">
                    {pdfDoc
                      ? 'I will answer using ONLY content from your PDF.'
                      : 'Upload a PDF first.'}
                  </p>

                  {pdfDoc && (
                    <div className="space-y-2.5 w-full max-w-sm">
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => setInputValue(s)}
                          className="w-full text-left px-4 py-3 rounded-xl bg-chat-suggestion hover:bg-chat-suggestion-hover border text-chat-suggestion-text"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'chat-message-enter',
                      message.role === 'user' ? 'flex justify-end' : 'flex justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[85%] sm:max-w-[80%] md:max-w-[75%] rounded-2xl px-4 py-3',
                        message.role === 'user'
                          ? 'bg-chat-user-bubble text-chat-user-text rounded-br-md'
                          : 'bg-chat-assistant-bubble text-chat-assistant-text rounded-bl-md border'
                      )}
                    >
                      <div className="text-sm whitespace-pre-line">
                        {message.role === 'assistant'
                          ? renderMessageContent(message.content)
                          : message.content}
                      </div>

                      {message.pageReferences?.length > 0 && (
                        <div className="mt-3 pt-3 border-t flex flex-wrap gap-1.5">
                          {message.pageReferences.map((page, i) => (
                            <button
                              key={i}
                              onClick={() => goToPage(page)}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-chat-page-tag text-chat-page-tag-text hover:bg-chat-page-tag-hover"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Page {page}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-chat-assistant-bubble border rounded-2xl px-4 py-4 flex gap-1.5">
                    <span className="dot bounce delay-0" />
                    <span className="dot bounce delay-150" />
                    <span className="dot bounce delay-300" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* MODEL SELECTOR + INPUT - FIXED COLORS */}
            <div className="p-3 border-t bg-chat-input-area rounded-bl-2xl flex-shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2 md:gap-3"
              >
                {/* Model dropdown - FIXED COLORS */}
                <div className="relative inline-block text-left flex-shrink-0">
                  <button
                    onClick={() => {
                      addLog(`Opened model menu (current: ${models.find((m) => m.key === selectedModel)?.label || selectedModel})`);
                      setShowModelMenu((s) => !s);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs max-w-[160px] hover:opacity-90 transition-all"
                    style={{ 
                      borderColor: isDark ? 'hsl(220, 30%, 25%)' : 'hsl(215, 20%, 80%)',
                      backgroundColor: isDark ? 'hsl(220, 35%, 15%)' : 'hsl(0, 0%, 100%)'
                    }}
                    type="button"
                  >
                    <span 
                      className="text-[11px] font-medium" 
                      style={{ 
                        color: isDark ? '#9CA3AF' : '#6B7280'
                      }}
                    >
                      Model:
                    </span>
                    <span 
                      className="font-bold text-sm truncate" 
                      style={{ 
                        color: isDark ? '#F3F4F6' : '#000000',
                        textShadow: isDark ? '0 0 1px rgba(255,255,255,0.5)' : 'none'
                      }}
                    >
                      {models.find((m) => m.key === selectedModel)?.label.split(' ')[0]} {models.find((m) => m.key === selectedModel)?.label.split(' ').slice(1).join(' ')}
                    </span>
                    <ChevronDown 
                      className="h-4 w-4 flex-shrink-0" 
                      style={{ 
                        color: isDark ? '#D1D5DB' : '#374151'
                      }} 
                    />
                  </button>

                  {showModelMenu && (
                    <div
                      className="absolute left-0 bottom-full mb-2 w-40 rounded-lg shadow-md border z-[9999] overflow-hidden"
                      style={{
                        backgroundColor: isDark ? '#1e293b' : 'hsl(0, 0%, 100%)',
                        borderColor: isDark ? '#334155' : 'hsl(215, 20%, 88%)'
                      }}
                      onMouseLeave={() => setShowModelMenu(false)}
                    >
                      <div className="py-0.5">
                        {models.map((m) => {
                          const isActive = selectedModel === m.key;
                          return (
                            <button
                              key={m.key}
                              onClick={() => {
                                setSelectedModel(m.key);
                                addLog(`UI selected model: ${m.label}`);
                                setShowModelMenu(false);
                              }}
                              className={cn(
                                'w-full text-left px-3 py-2 flex items-center justify-between text-sm transition-colors',
                                isActive
                                  ? isDark ? 'font-bold' : 'bg-blue-50 font-bold'
                                  : isDark ? 'font-medium' : 'hover:bg-gray-100 font-medium'
                              )}
                              style={{ 
                                color: isDark ? '#FFFFFF' : '#000000',
                                backgroundColor: isActive && isDark ? '#334155' : (isDark ? 'transparent' : ''),
                                ...(isDark && !isActive ? {
                                  ':hover': { backgroundColor: '#334155' }
                                } : {})
                              }}
                              onMouseEnter={(e) => {
                                if (isDark && !isActive) {
                                  e.currentTarget.style.backgroundColor = '#334155';
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (isDark && !isActive) {
                                  e.currentTarget.style.backgroundColor = 'transparent';
                                }
                              }}
                              type="button"
                            >
                              <span className="truncate">{m.label}</span>
                              {isActive && (
                                <Check 
                                  className="h-4 w-4 flex-shrink-0 ml-2" 
                                  style={{ 
                                    color: isDark ? '#60A5FA' : '#3B82F6'
                                  }} 
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Input */}
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={pdfDoc ? 'Ask about your document...' : 'Upload a PDF first'}
                  disabled={!pdfDoc || isLoading}
                  className="flex-1 bg-chat-input border rounded-xl h-12 md:h-14 text-sm min-w-0 text-chat-input-text"
                />

                {/* Send button */}
                <Button
                  type="submit"
                  size="icon"
                  disabled={!inputValue.trim() || !pdfDoc || isLoading}
                  className="bg-chat-send text-chat-send-foreground hover:bg-chat-send-hover h-12 w-12 md:h-14 md:w-14 rounded-xl shadow-sm flex-shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>

              <div className="mt-2 text-xs text-muted-foreground">
                AI might miss some details. Please check the PDF for complete information.
              </div>
            </div>
          </>
        )}
      </div>

      {/* LIMIT MODAL */}
      {limitModal.open && (
        <div className="fixed inset-0 z-60 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setLimitModal({ open: false })} />
          <div className="relative z-70 max-w-md w-full bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h3 className="text-lg font-semibold">Model limit exceeded</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {limitModal.message}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => setLimitModal({ open: false })}
                className="h-9 w-9"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}