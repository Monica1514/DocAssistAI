import { ChevronRight, ChevronDown, FileText, BookOpen, Search } from 'lucide-react';
import { usePDF } from '@/contexts/PDFContext';
import { cn } from '@/lib/utils';
import { TOCItem } from '@/types/pdf';
import { useState } from 'react';
import { PDFTableOfContents } from './PDFTableOfContents';

function TOCItemComponent({ item, depth = 0 }: { item: TOCItem; depth?: number }) {
  const { currentPage, goToPage } = usePDF();
  const [isExpanded, setIsExpanded] = useState(false);
  const hasMultiplePages = item.pages && item.pages.length > 1;
  const isActive = item.pages?.includes(currentPage) || currentPage === item.page;

  return (
    <div>
      <div
        className={cn(
          "w-full text-left px-3 py-2 rounded-md text-sm transition-all duration-200 toc-item flex items-center gap-2",
          "hover:bg-sidebar-accent",
          isActive 
            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium" 
            : "text-sidebar-foreground/80",
          depth > 0 && "ml-3"
        )}
        style={{ paddingLeft: `${12 + depth * 12}px` }}
      >
        {hasMultiplePages ? (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-0.5 hover:bg-sidebar-accent/50 rounded"
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </button>
        ) : (
          <ChevronRight className={cn(
            "h-3 w-3 transition-transform",
            isActive && "text-sidebar-primary-foreground"
          )} />
        )}
        <button
          onClick={() => goToPage(item.page)}
          className="truncate flex-1 text-left hover:underline"
        >
          {item.title}
        </button>
        <span className="text-xs text-sidebar-foreground/50 shrink-0">
          {hasMultiplePages ? `${item.pages.length} pages` : `p.${item.page}`}
        </span>
      </div>
      
      {/* Show all page links when expanded */}
      {hasMultiplePages && isExpanded && (
        <div className="ml-8 mt-1 mb-2 space-y-1">
          {item.pages.map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => goToPage(pageNum)}
              className={cn(
                "block w-full text-left text-xs px-3 py-1.5 rounded hover:bg-sidebar-accent transition-colors",
                currentPage === pageNum 
                  ? "bg-sidebar-primary/50 text-sidebar-primary-foreground font-medium"
                  : "text-sidebar-foreground/60"
              )}
            >
              → Page {pageNum}
            </button>
          ))}
        </div>
      )}
      
      {item.children?.map((child) => (
        <TOCItemComponent key={child.id} item={child} depth={depth + 1} />
      ))}
    </div>
  );
}

export function TOCSidebar() {
  const { isSidebarOpen, toc, totalPages, document, searchResults, goToPage, searchQuery } = usePDF();

  if (!isSidebarOpen) return null;

  // Group search results by page
  const groupedResults = searchResults.reduce((acc, result) => {
    const existing = acc.find(g => g.page === result.page);
    if (existing) {
      existing.matches.push(result);
    } else {
      acc.push({ page: result.page, matches: [result] });
    }
    return acc;
  }, [] as { page: number; matches: typeof searchResults }[]);

  return (
    <aside className="w-72 bg-sidebar-background border-r border-sidebar-border flex flex-col h-full animate-fade-in shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border shrink-0">
        <div className="flex items-center gap-2 text-sidebar-foreground">
          <BookOpen className="h-4 w-4 text-sidebar-primary" />
          <span className="font-medium text-sm">Table of Contents</span>
        </div>
      </div>

      {/* Scrollable TOC List */}
      <div className="flex-1 overflow-y-auto doc-scrollbar p-2 min-h-0">
        {!document ? (
          <div className="flex flex-col items-center justify-center h-full text-sidebar-foreground/60 p-4">
            <FileText className="h-12 w-12 mb-3 opacity-50" />
            <p className="text-sm text-center">Upload a PDF to view the table of contents</p>
          </div>
        ) : (
          <PDFTableOfContents />
        )}
      </div>

      {/* Search Results Section */}
      {searchQuery && searchResults.length > 0 && (
        <div className="border-t border-sidebar-border shrink-0 max-h-[40%] flex flex-col">
          <div className="flex items-center gap-2 text-sidebar-foreground p-3 border-b border-sidebar-border/50">
            <Search className="h-4 w-4 text-sidebar-primary" />
            <span className="text-xs font-medium truncate">Results for "{searchQuery}"</span>
            <span className="ml-auto text-xs bg-sidebar-primary text-sidebar-primary-foreground px-2 py-0.5 rounded-full shrink-0">
              {searchResults.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto doc-scrollbar p-2 space-y-2">
            {groupedResults.map((group) => (
              <div key={group.page} className="space-y-1">
                <button
                  onClick={() => goToPage(group.page)}
                  className="w-full text-left text-xs font-semibold text-sidebar-primary px-2 py-1 hover:bg-sidebar-accent rounded transition-colors"
                >
                  Page {group.page} ({group.matches.length} match{group.matches.length > 1 ? 'es' : ''})
                </button>
                {group.matches.map((result, idx) => (
                  <button
                    key={idx}
                    onClick={() => goToPage(result.page)}
                    className="w-full text-left text-[11px] px-3 py-1.5 rounded hover:bg-sidebar-accent text-sidebar-foreground/70 transition-colors"
                  >
                    <p className="leading-relaxed line-clamp-2">{result.text}</p>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
