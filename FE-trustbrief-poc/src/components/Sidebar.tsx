import { FileText, Clock } from 'lucide-react';
import { Report } from '../App';

interface SidebarProps {
  reports: Report[];
  onSelectReport: (report: Report) => void;
  selectedReportId?: string;
}

export function Sidebar({ reports, onSelectReport, selectedReportId }: SidebarProps) {
  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="w-[10%] min-w-[200px] max-w-[280px] bg-neutral-800 text-neutral-100 flex flex-col border-r border-neutral-700">
      <div className="p-4 border-b border-neutral-700">
        <h2 className="flex items-center gap-2 text-neutral-100">
          <FileText className="h-5 w-5" />
          Saved Reports
        </h2>
      </div>
      
      <div className="flex-1 overflow-auto">
        {reports.length === 0 ? (
          <div className="p-4 text-neutral-500 text-center">
            <p>No reports yet</p>
          </div>
        ) : (
          <div className="p-2">
            {reports.map((report) => (
              <button
                key={report.id}
                onClick={() => onSelectReport(report)}
                className={`w-full text-left p-3 rounded-lg mb-2 transition-colors ${
                  selectedReportId === report.id
                    ? 'bg-emerald-600 text-white'
                    : 'hover:bg-neutral-700 text-neutral-100'
                }`}
              >
                <div className="truncate">
                  {report.appName === '-' 
                    ? report.content?.resolved_entity?.product_name 
                    : report.appName}
                </div>
                {report.vendorName && (
                  <div className={`truncate ${selectedReportId === report.id ? 'text-emerald-100' : 'text-neutral-400'}`}>
                    {report.vendorName}
                  </div>
                )}
                <div className={`flex items-center gap-1 mt-1 ${selectedReportId === report.id ? 'text-emerald-200' : 'text-neutral-500'}`}>
                  <Clock className="h-3 w-3" />
                  <span>{formatDate(report.timestamp)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}