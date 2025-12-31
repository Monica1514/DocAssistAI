import { useState, useEffect, useRef } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePDF } from "@/contexts/PDFContext";
import { cn } from "@/lib/utils";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export function PDFViewer() {
  const {
    document: pdfDoc,
    currentPage,
    setCurrentPage,
    totalPages,
    setTotalPages,
    zoom,
    setZoom,
    isChatOpen,
  } = usePDF();

  const viewerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1200);

  // Auto-measure container width
  useEffect(() => {
    const updateWidth = () => {
      if (viewerRef.current) {
        setContainerWidth(viewerRef.current.offsetWidth - 40); 
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const onDocumentLoadSuccess = ({ numPages }: any) => {
    setTotalPages(numPages);
  };

  const handleZoomIn = () => setZoom(Math.min(zoom + 10, 300));
  const handleZoomOut = () => setZoom(Math.max(zoom - 10, 30));
  const handleResetZoom = () => setZoom(100);

  if (!pdfDoc) {
    return (
      <div className="flex-1 flex items-center justify-center bg-secondary/30">
        <div className="text-center p-8 max-w-md">
          <FileText className="h-10 w-10 text-primary mx-auto" />
          <h2 className="text-2xl font-semibold mt-4">Upload a PDF</h2>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex-1 flex flex-col bg-secondary/30 overflow-hidden transition-all duration-300",
        isChatOpen && "mr-[420px]"
      )}
    >
      {/* Toolbar */}
      <div className="h-12 bg-card border-b border-border flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
          >
            <ChevronLeft />
          </Button>

          <span className="text-sm">
            {currentPage} / {totalPages}
          </span>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          >
            <ChevronRight />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleZoomOut}>
            <ZoomOut />
          </Button>
          <span className="w-12 text-center text-sm">{zoom}%</span>
          <Button variant="ghost" size="icon" onClick={handleZoomIn}>
            <ZoomIn />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleResetZoom}>
            <RotateCw />
          </Button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div
        ref={viewerRef}
        className="flex-1 overflow-auto doc-scrollbar p-6 flex justify-center"
      >
        <Document file={pdfDoc.file} onLoadSuccess={onDocumentLoadSuccess}>
          <Page
            pageNumber={currentPage}
            width={(containerWidth * zoom) / 100}  
            renderTextLayer={true}
            renderAnnotationLayer={true}
            devicePixelRatio={3}
          />
        </Document>
      </div>
    </div>
  );
}