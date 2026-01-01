// Header Component - With PDF Upload
import { Search, Menu, FileText, Sun, Moon, RefreshCw, Upload, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePDF } from '@/contexts/PDFContext';
import { useTheme } from '@/hooks/useTheme';
import { useState, useRef } from 'react';
import { cn } from '@/lib/utils';

export function Header() {
  const { 
    document, 
    searchQuery, 
    setSearchQuery, 
    isSidebarOpen,
    setIsSidebarOpen,
    refreshDocument,
    uploadPDF,
    deleteUserPDF,
    isUploading,
    userPdfInfo,
    isUserPdfActive,
  } = usePDF();
  const { theme, toggleTheme } = useTheme();

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      setUploadError('Please select a PDF file');
      return;
    }

    // Validate file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File size must be less than 50MB');
      return;
    }

    setUploadError(null);

    try {
      await uploadPDF(file);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
    }
  };

  const handleDeleteUserPDF = async () => {
    try {
      await deleteUserPDF();
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const formatTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const hoursRemaining = Math.max(0, Math.floor((expires.getTime() - now.getTime()) / (1000 * 60 * 60)));
    
    if (hoursRemaining < 1) return 'Less than 1 hour';
    if (hoursRemaining === 1) return '1 hour';
    return `${hoursRemaining} hours`;
  };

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
            {/* Upload Button */}
            <div className="relative">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="hidden"
                id="pdf-upload"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className={cn(
                  "gap-2",
                  isUserPdfActive && "border-green-500 dark:border-green-600"
                )}
                title="Upload your own PDF"
              >
                <Upload className={cn("h-4 w-4", isUploading && "animate-spin")} />
                <span className="hidden md:inline">
                  {isUploading ? 'Uploading...' : isUserPdfActive ? 'Replace PDF' : 'Upload PDF'}
                </span>
              </Button>
            </div>

            {/* User PDF Info Badge */}
            {isUserPdfActive && userPdfInfo && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-green-700 dark:text-green-300 truncate max-w-[150px]">
                    {userPdfInfo.fileName}
                  </span>
                  <span className="text-[10px] text-green-600 dark:text-green-400">
                    Expires in {formatTimeRemaining(userPdfInfo.expiresAt)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="h-6 w-6 text-green-700 dark:text-green-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  title="Delete uploaded PDF"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}

            {document && !isUserPdfActive && (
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

      {/* Upload Error Toast */}
      {uploadError && (
        <div className="fixed top-20 right-4 z-50 max-w-md animate-in slide-in-from-top">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 shadow-lg flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800 dark:text-red-200">Upload Failed</p>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">{uploadError}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setUploadError(null)}
              className="h-6 w-6 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-800/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-in fade-in">
          <div className="bg-card border border-border rounded-lg shadow-xl p-6 max-w-md w-full mx-4 animate-in zoom-in-95">
            <h3 className="text-lg font-semibold mb-2">Delete Uploaded PDF?</h3>
            <p className="text-sm text-muted-foreground mb-4">
              This will delete your uploaded PDF and switch back to the default document. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteUserPDF}
              >
                Delete PDF
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}