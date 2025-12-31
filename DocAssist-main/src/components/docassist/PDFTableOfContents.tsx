import { ChevronRight } from 'lucide-react';
import { usePDF } from '@/contexts/PDFContext';
import { cn } from '@/lib/utils';

const tocEntries = [
   { id: "1", title: "Accept the NOC - Use a Different Release", page: 4 },
  { id: "2", title: "Accept the NOC - Use This Release", page: 8 },
  { id: "3", title: "Checker Approve This Release", page: 12 },
  { id: "4", title: "Checker Reject This Release", page: 17 },
  { id: "5", title: "Checker Send Back for Clarification", page: 21 },
  { id: "6", title: "Checker Update Issues List or Comment", page: 25 },
  { id: "7", title: "Update Release", page: 29 },
  { id: "8", title: "Decline the NOC Cancel the NOC", page: 40 },
  { id: "9", title: "Management Review", page: 43 },
  { id: "10", title: "Post Precert Notifications", page: 47 },
  { id: "11", title: "Program Timing - Set/Update Commit", page: 52 },
  { id: "12", title: "Release Create", page: 62 },
  { id: "13", title: "Release Process-1", page: 73 },
  { id: "14", title: "Release Process-2", page: 80 },
  { id: "15", title: "Reviews General Requirements", page: 88 },
  { id: "16", title: "RO Respond to Checker", page: 95},
  { id: "17", title: "RO Update Checker", page: 99 },
  { id: "18", title: "RRB Approved in Review Board", page: 103 },
  { id: "19", title: "RRB Assign a Meeting Date", page: 109 },
  { id: "20", title: "RRB Change Meeting Date", page: 113 },
  { id: "21", title: "RRB Not Required", page: 117},
  { id: "22", title: "RRB Rejected in Review Board", page: 121 },
  { id: "23", title: "RRB Update Issues List", page: 125 },
  { id: "24", title: "This Release is Complete", page: 129 },
  { id: "25", title: "Update Commit", page: 140 },
  { id: "26", title: "User Comment", page: 145 },
  { id: "27", title: "Default Status Page", page: 150 },
  { id: "28", title: "Effects Notifications", page: 161 },
  { id: "29", title: "Manager Approve this Release", page: 167 },
  { id: "30", title: "Manager Reject this Release", page: 172 },
  { id: "31", title: "Manager Send Back for Clarification", page: 176 },
  { id: "32", title: "Manager Update Issues List or Comment", page: 180 },
  { id: "33", title: "Program Entity", page: 184 },
  { id: "34", title: "Release Create", page: 193 },
  { id: "35", title: "Release Process Effect", page: 204 },
  { id: "36", title: "Release Time Audit", page: 212 },
  { id: "37", title: "RO Respond to Manager", page: 217 },
  { id: "38", title: "RO Respond to SMG", page: 221 },
  { id: "39", title: "RO Update Manager", page: 226 },
  { id: "40", title: "SMG Approve this Release", page: 230 },
  { id: "41", title: "SMG Check In", page: 237 },
  { id: "42", title: "SMG Reject this Release", page: 242 },
  { id: "43", title: "SMG Send Back for Clarification", page: 250 },
  { id: "44", title: 'SMG Set Release to "T" Status', page: 256 },
  { id: "45", title: 'SMG Set Release to "W" Status', page: 262 },
  { id: "46", title: "SMG Update Issues List", page: 267 },
  { id: "47", title: "SMG Update Release Information", page: 278 },
  { id: "48", title: "This Release is Complete", page: 281 },
  { id: "49", title: "Update Attachments", page: 293 },
  { id: "50", title: "Update Program Timing", page: 297 },
  { id: "51", title: "Update Release", page: 303 },
  { id: "50", title: "Views or Buttons On the Top Level Page", page: 326 },
  { id: "51", title: "Cdms Api Service Logger.java", page: 334 },
  { id: "52", title: "Cdms Methods.java", page: 336 },
  { id: "53", title: "Cdms Methods Details.java", page: 338 },
  { id: "54", title: "Cdms Methods Service.java", page: 372 },
  { id: "55", title: "Cdms Methods Service Locator.java", page: 373 },
  { id: "56", title: "Copy Cdms Bom.java", page: 377 },
  { id: "57", title: "PreCert Audit Examples", page: 399 },
  { id: "58", title: "PreCert Steps.md", page: 408 },
  { id: "59", title: "Release process - simulate screenshots", page: 411 },
  { id: "60", title: "Release Process", page: 421 },
  { id: "61", title: "Release Time Audit Failures", page: 424 },
  { id: "62", title: "Release To CDMS_11-18-2025", page: 425 },
  { id: "63", title: "Simulate Release Utilities", page: 431 },
  { id: "64", title: "TriCon Create Release", page: 513 },
  { id: "65", title: "TriCon Pre Release Audits", page: 518 },
  { id: "66", title: "TriConRunAudit.pl", page: 546 },
  { id: "67", title: "TriConSetReleaseToE.pl", page: 573 },
  { id: "68", title: "TriConUpdateRelease.pl", page: 611 },
  { id: "69", title: "CDMS_Release Process_map", page: 629 },
  { id: "70", title: "Release process overview", page: 637 },
  { id: "71", title: "Release Process Data", page: 652 },
  { id: "72", title: "Release To CDMS_06-08-2021", page: 692 },
  { id: "73", title: "Release Types", page: 697 },
  { id: "74", title: "Release WorkFlow Misc Reference", page: 699 },
  { id: "75", title: "PreCert Error Report", page: 700 },
  { id: "76", title: "Release Process DataV2", page: 705 },
  { id: "77", title: "Release Timing Matrix", page: 712 },
  { id: "78", title: "Release Process Views", page: 713 },
];
interface TOCEntryProps {
  id: number;
  title: string;
  page: number;
  onNavigate: (page: number) => void;
  isActive: boolean;
}

function TOCEntry({ id, title, page, onNavigate, isActive }: TOCEntryProps) {
  return (
    <button
      onClick={() => onNavigate(page)}
      className={cn(
        "w-full text-left px-3 py-2 rounded-md text-sm transition-all duration-200 flex items-center gap-2 group",
        "hover:bg-sidebar-accent",
        isActive 
          ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium" 
          : "text-sidebar-foreground/80"
      )}
    >
      <ChevronRight className={cn(
        "h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5",
        isActive && "text-sidebar-primary-foreground"
      )} />
      <span className="text-xs text-sidebar-foreground/50 shrink-0 w-6">{id}.</span>
      <span className="truncate flex-1">{title}</span>
      <span className="text-xs text-sidebar-primary font-medium shrink-0 opacity-70 group-hover:opacity-100">
        p.{page}
      </span>
    </button>
  );
}

export function PDFTableOfContents() {
  const { currentPage, goToPage } = usePDF();

  return (
    <div className="space-y-0.5">
      {tocEntries.map((entry) => (
        <TOCEntry
          key={entry.id}
          id={entry.id}
          title={entry.title}
          page={entry.page}
          onNavigate={goToPage}
          isActive={currentPage === entry.page}
        />
      ))}
    </div>
  );
}

export { tocEntries };