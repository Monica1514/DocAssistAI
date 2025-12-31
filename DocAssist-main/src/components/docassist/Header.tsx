// Header Component - Simplified (NO USER UPLOADS)
import { Search, Menu, FileText, Sun, Moon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePDF } from '@/contexts/PDFContext';
import { useTheme } from '@/hooks/useTheme';
import { useState } from 'react';

export function Header() {
  const { 
    document, 
    searchQuery, 
    setSearchQuery, 
    isSidebarOpen,
    setIsSidebarOpen,
    refreshDocument,
  } = usePDF();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <header className="h-16 bg-card border-b border-border flex items-center px-4 gap-4 shadow-doc-sm">
        {/* Sidebar Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="text-muted-foreground hover:text-foreground hover:bg-secondary"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-navy">
            <FileText className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-foreground hidden sm:inline">DocAssist</span>
        </div>

        {/* Actions */}
        <div className="absolute top-4 right-4 flex items-center gap-3">
          <div className="flex items-center gap-2">
            {document && (
              <>
                <span className="text-sm text-muted-foreground hidden md:inline truncate max-w-[200px]">
                  {document.name}
                </span>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={refreshDocument}
                  title="Refresh document"
                  className="text-muted-foreground hover:text-foreground hover:bg-secondary"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </>
            )}

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="text-muted-foreground hover:text-foreground hover:bg-secondary"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>
    </>
  );
}