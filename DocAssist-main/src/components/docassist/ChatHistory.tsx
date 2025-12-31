// Chat History Component - FIXED for light/dark mode
import { useState, useEffect } from 'react';
import { MessageSquare, Pencil, Trash2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChatSession } from '@/hooks/useChatHistory';
import { cn } from '@/lib/utils';

interface ChatHistoryProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, newTitle: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function ChatHistory({
  sessions,
  activeSessionId,
  onSelectSession,
  onRenameSession,
  onDeleteSession,
}: ChatHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  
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

  // Start editing a session title
  const startEditing = (session: ChatSession) => {
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  // Save the edited title
  const saveEdit = () => {
    if (editingId && editTitle.trim()) {
      onRenameSession(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
  };

  // Format date for display
  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  if (sessions.length === 0) {
    return (
      <div className="p-4 text-center" style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}>
        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-xs">No chat history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-1 p-2">
      {sessions.map((session) => (
        <div
          key={session.id}
          className={cn(
            "group relative rounded-lg transition-all duration-200 border",
            activeSessionId === session.id
              ? isDark 
                ? "bg-chat-hover border-chat-border" 
                : "bg-blue-50 border-blue-200"
              : isDark
                ? "hover:bg-chat-hover border-transparent"
                : "hover:bg-gray-100 border-transparent"
          )}
        >
          {editingId === session.id ? (
            // Editing mode
            <div className="flex items-center gap-1 p-2">
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="h-7 text-xs bg-chat-input border-chat-input-border"
                style={{ 
                  color: isDark ? '#FFFFFF' : '#111827',
                  backgroundColor: isDark ? 'hsl(220, 35%, 15%)' : 'hsl(0, 0%, 100%)'
                }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') cancelEdit();
                }}
              />
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-green-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                onClick={saveEdit}
              >
                <Check className="h-3 w-3" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                onClick={cancelEdit}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            // Normal mode
            <button
              onClick={() => onSelectSession(session.id)}
              className="w-full text-left p-2.5 rounded-lg"
            >
              <div className="flex items-start gap-2">
                <MessageSquare 
                  className="h-4 w-4 mt-0.5 shrink-0" 
                  style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}
                />
                <div className="flex-1 min-w-0">
                  <p 
                    className="text-sm font-medium truncate"
                    style={{ color: isDark ? '#F3F4F6' : '#111827' }}
                  >
                    {session.title}
                  </p>
                  <p 
                    className="text-[10px] mt-0.5"
                    style={{ color: isDark ? '#9CA3AF' : '#6B7280' }}
                  >
                    {formatDate(session.updatedAt)} • {session.messages.length} messages
                  </p>
                </div>
              </div>
              
              {/* Action buttons - show on hover */}
              <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                <Button
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "h-6 w-6",
                    isDark 
                      ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700" 
                      : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    startEditing(session);
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </button>
          )}
        </div>
      ))}
    </div>
  );
}