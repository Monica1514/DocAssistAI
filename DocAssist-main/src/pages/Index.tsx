import { PDFProvider } from '@/contexts/PDFContext';
import { Header } from '@/components/docassist/Header';
import { TOCSidebar } from '@/components/docassist/TOCSidebar';
import { PDFViewer } from '@/components/docassist/PDFViewer';
import { ChatPanel } from '@/components/docassist/ChatPanel';

const Index = () => {
  return (
    <PDFProvider>
      <div className="h-screen flex flex-col bg-background overflow-hidden">
        <Header />
        <div className="flex-1 flex overflow-hidden min-h-0">
          <TOCSidebar />
          <PDFViewer />
          <ChatPanel />
        </div>
      </div>
    </PDFProvider>
  );
};

export default Index;
