import { useState, useEffect } from 'react';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { ReportView } from './components/ReportView';
import { AlertCircle } from 'lucide-react';
import { Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';

export interface ReportContent {
  resolved_entity: {
    product_name: string;
    vendor_name: string;
    official_website: string;
    entity_confidence: string;
    resolution_notes: string;
  };
  risk_level: string;
  normalized_residual_risk: number;
  likelihood: number;
  impact: number;
  control_effectiveness: number;
  rationale: {
    likelihood: string;
    impact: string;
    control_effectiveness: string;
  };
  classification: {
    primary_category: string;
    secondary_categories: string[];
    deployment_model: string;
    typical_users: string;
    data_sensitivity: string;
  };
  security_posture_summary: {
    description_usage: string;
    vendor_reputation: string;
    cve_trends: string;
    incidents_abuse_signals: string;
    data_handling_compliance: string;
    deployment_admin_controls: string;
    overall_assessment: string;
  };
  safer_alternatives: Array<{
    name: string;
    vendor: string;
    category: string;
    website: string;
    rationale: string;
  }>;
  citations: Array<{
    id: string;
    title: string;
    url: string;
    source_type: string;
    note: string;
  }>;
}

export interface Report {
  id: string;
  appName: string;
  vendorName?: string;
  url?: string;
  additionalInfo?: string;
  timestamp: Date;
  content: ReportContent;
}

type TrustBriefApiResponse = {
  id: string;
  appName: string;
  timestamp: string;
  url: string;
  content: ReportContent;
};

function ReportRoute({
  reports,
  onRegenerateReport,
}: {
  reports: Report[];
  onRegenerateReport: (additionalInfo: string) => Promise<void> | void;
}) {
  const { id } = useParams();
  const report = reports.find((r) => r.id === id);

  if (!report) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-neutral-400">Report not found.</div>
      </div>
    );
  }

  return <ReportView report={report} onRegenerateReport={onRegenerateReport} />;
}

export default function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | undefined>(undefined);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const API_BASE = import.meta.env.VITE_API_BASE_URL;
  // Load reports from backend (which reads the reports folder) on first render
 useEffect(() => {
   const loadSavedReports = async () => {
     try {
       const res = await fetch(`${API_BASE}/saved_reports`);
       if (!res.ok) {
         console.error('Failed to load saved reports:', res.statusText);
         return;
       }

       const data = await res.json();

       const mapped: Report[] = data.map((item: any) => ({
         id: item.id,
         appName: item.appName,
         vendorName: item.vendorName,
         url: item.url,
         additionalInfo: item.additionalInfo,
         // Convert timestamp string -> Date for Sidebar formatting
         timestamp: new Date(item.timestamp),
         content: item.content,
       }));

       setReports(mapped);
     } catch (e) {
       console.error('Error loading saved reports:', e);
     }
   };

   loadSavedReports();
 }, []);

   useEffect(() => {
    const match = location.pathname.match(/^\/reports\/(.+)$/);
    if (match) {
      setSelectedReportId(match[1]);
    } else {
      setSelectedReportId(undefined);
    }
  }, [location.pathname]);

  const selectedReport = reports.find((r) => r.id === selectedReportId);

  const handleGenerateReport = async (
    appName?: string,
    vendorName?: string,
    url?: string,
    additionalInfo?: string
  ) => {
        // 1️⃣ Normalize values for comparison
    const normalizedAppName = appName?.trim().toLowerCase();
    const normalizedUrl = url?.trim().toLowerCase();

    // 2️⃣ Check if a report with same URL or app name already exists
    const existing = reports.find((r) => {
      const rApp = r.appName?.trim().toLowerCase();
      const rUrl = r.content.resolved_entity.official_website?.trim().toLowerCase();
      console.log('Checking report:', { rApp, rUrl });

      const sameUrl =
        normalizedUrl &&
        rUrl &&
        rUrl === normalizedUrl;

      const sameAppName =
        normalizedAppName &&
        rApp &&
        rApp === normalizedAppName;

      return sameUrl || sameAppName;
    });
    console.log('Existing report check:', existing);
    if (existing) {
      // 3️⃣ If found, just go to that report and skip all API work
      navigate(`/reports/${existing.id}`); // or setSelectedReportId(existing.id) if not using router
      return;
    }
    setIsGenerating(true);
    setError(null);
    const API_BASE = import.meta.env.VITE_API_BASE_URL;

    try {
      const response = await fetch(`${API_BASE}/generate_trust_brief`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          app_name: appName || undefined,
          vendor_name: vendorName || undefined,
          url: url || undefined,
          additional_info: additionalInfo || undefined,
        }),
      });
      console.log(response.body)
      if (!response.ok) {
        throw new Error(`Failed to generate report: ${response.statusText}`);
      }

      const data = await response.json();

      // Transform API response to match our Report interface
      const newReport: Report = {
        id: data.id,
        appName: data.appName || appName,
        vendorName: data.vendorName || vendorName,
        url: data.url || url,
        additionalInfo: data.additionalInfo || additionalInfo,
        timestamp: new Date(data.timestamp),
        content: data.content,
      };

      setReports((prev) => [newReport, ...prev]);
      // setSelectedReportId(newReport.id);
      navigate(`/reports/${newReport.id}`); 
    } catch (err) {
      console.error('Error generating report:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectReport = (report: Report) => {
    // setSelectedReportId(report.id);
    // setError(null);
    setError(null);
    navigate(`/reports/${report.id}`);
  };

  const handleGoToLanding = () => {
    // setSelectedReportId(undefined);
    // setError(null);
    setError(null);
    navigate('/');
  };

  const handleRegenerateReport = async (additionalInfo: string) => {
    if (!selectedReport) return;

    setIsGenerating(true);
    setError(null);
    const API_BASE = import.meta.env.VITE_API_BASE_URL;

    try {
      const response = await fetch(`${API_BASE}/generate_trust_brief`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          app_name: selectedReport.appName,
          vendor_name: selectedReport.vendorName,
          url: selectedReport.url,
          additional_info: additionalInfo,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to regenerate report: ${response.statusText}`);
      }

      const data: TrustBriefApiResponse = await response.json();

      // Transform API response to match our Report interface
      const updatedReport: Report = {
        id: data.id,
        appName: data.appName || selectedReport.appName,
        vendorName: data.content.resolved_entity.vendor_name || selectedReport.vendorName,
        url: data.url || selectedReport.url,
        // additionalInfo: data.content.additional_info || additionalInfo,
        timestamp: new Date(data.timestamp),
        content: data.content,
      };

      setReports((prev) => [updatedReport, ...prev]);
      setSelectedReportId(updatedReport.id);
    } catch (err) {
      console.error('Error regenerating report:', err);
      setError(err instanceof Error ? err.message : 'Failed to regenerate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-screen bg-neutral-900">
      <Sidebar
        reports={reports}
        onSelectReport={handleSelectReport}
        selectedReportId={selectedReportId}
      />

      <div className="flex-1 flex flex-col">
        <TopBar onGoToLanding={handleGoToLanding} />

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          {error && (
            <div className="max-w-5xl mx-auto px-6 py-4">
              <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-red-400 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium mb-1">Error</div>
                  <div>{error}</div>
                </div>
              </div>
            </div>
          )}

          {isGenerating ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto"></div>
                <div className="text-neutral-400">Generating trust brief...</div>
              </div>
            </div>
          ) : (
            <Routes>
              <Route
                path="/"
                element={<LandingPage onGenerateReport={handleGenerateReport} />}
              />
              <Route
                path="/reports/:id"
                element={
                  <ReportRoute
                    reports={reports}
                    onRegenerateReport={handleRegenerateReport}
                  />
                }
              />
            </Routes>
          )}
        </div>
      </div>
    </div>
  );

}
