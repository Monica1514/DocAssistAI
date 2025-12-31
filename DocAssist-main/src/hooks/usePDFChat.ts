import { useState, useCallback } from 'react';
import { toast } from '@/hooks/use-toast';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export function usePDFChat() {
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(async (
    message: string,
    model?: string,
    fileUri?: string | null
  ): Promise<{ answer: string; pageReferences: number[] }> => {
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, model, fileUri }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ 
          error: `HTTP ${response.status}: ${response.statusText}`,
          details: 'Failed to parse error response'
        }));
        const errorMsg = errorData.details 
          ? `${errorData.error || 'Failed to get response'}: ${errorData.details}`
          : (errorData.error || `HTTP ${response.status}: Failed to get response`);
        throw new Error(errorMsg);
      }

      const data = await response.json();

      // Extract page references from reply
      const pageRegex = /\[?Page\s*(\d+)\]?/gi;
      const pageReferences = [...data.reply.matchAll(pageRegex)].map((match) => parseInt(match[1], 10));
      const uniquePages = [...new Set(pageReferences)].sort((a, b) => a - b);

      return {
        answer: data.reply,
        pageReferences: uniquePages,
      };
    } catch (error) {
      console.error('Chat error:', error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to get response",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { sendMessage, isLoading };
}
