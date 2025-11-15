import { useState } from 'react';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './components/LandingPage';
import { ReportView } from './components/ReportView';
import { AlertCircle } from 'lucide-react';

export interface Report {
  id: string;
  appName: string;
  vendorName?: string;
  url?: string;
  additionalInfo?: string;
  timestamp: Date;
  content: {
    likelihood: number;
    impact: number;
    control_effectiveness: number;
    inherent_risk: number;
    residual_risk: number;
    normalized_residual_risk: number;
    risk_level: string;
    rationale: {
      likelihood: string;
      impact: string;
      control_effectiveness: string;
    };
    resolved_entity: {
      product_name: string;
      vendor_name: string;
      official_website: string;
      entity_confidence: string;
      resolution_notes: string;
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
  };
}

// Mock data generator
const generateMockReport = (
  appName: string,
  vendorName?: string,
  url?: string,
  additionalInfo?: string
): Report => {
  const likelihood = Math.floor(Math.random() * 3) + 3; // 3-5
  const impact = Math.floor(Math.random() * 3) + 3; // 3-5
  const control_effectiveness = parseFloat((Math.random() * 0.5 + 0.2).toFixed(1)); // 0.2-0.7
  const inherent_risk = likelihood * impact;
  const residual_risk = parseFloat((inherent_risk * (1 - control_effectiveness)).toFixed(2));
  const normalized_residual_risk = parseFloat((residual_risk * 4).toFixed(2));
  const risk_level = normalized_residual_risk >= 60 ? 'High' : normalized_residual_risk >= 40 ? 'Medium' : 'Low';

  return {
    id: crypto.randomUUID(),
    appName,
    vendorName,
    url,
    additionalInfo,
    timestamp: new Date(),
    content: {
      likelihood,
      impact,
      control_effectiveness,
      inherent_risk,
      residual_risk,
      normalized_residual_risk,
      risk_level,
      rationale: {
        likelihood: `${appName} is a widely used application, which by its nature presents a common target for attackers. Its widespread adoption increases exposure. Historically, similar applications have been subject to vulnerabilities. Without specific vulnerability data for this instance, the general threat landscape for such a popular application suggests a 'likely' probability of a security event. This aligns with NIST SP 800-30 Rev.1, reflecting a high threat exposure for commonly deployed software.`,
        impact: `The application's primary function involves handling data that could include sensitive information such as credentials, configuration files, and potentially regulated data. A compromise could lead to unauthorized access to critical systems, data breaches, service disruption, or reputational damage. If regulated data (e.g., PII) is involved, the regulatory and compliance consequences could be severe. This aligns with NIST FIPS 199 and ISO/IEC 27005:2018, indicating a 'high' magnitude of harm if a security event occurs.`,
        control_effectiveness: `${additionalInfo || 'No specific information about implemented security controls'} has been provided. While the application may offer some security features, the effectiveness of these depends heavily on user configuration and the broader IT environment. In the absence of explicit evidence of strong, comprehensive, or tested controls, this score reflects basic or ad hoc controls at best, as per ISO/IEC 27005:2018 and FAIR model principles regarding unknown or unverified control strength.`
      },
      resolved_entity: {
        product_name: appName,
        vendor_name: vendorName || 'Unknown Vendor',
        official_website: url || 'https://example.com',
        entity_confidence: vendorName && url ? 'High' : 'Medium',
        resolution_notes: 'The product name, vendor, and official website were directly provided or inferred from the input.'
      },
      classification: {
        primary_category: 'Software Application',
        secondary_categories: ['Enterprise Software', 'Productivity Tool', 'Cloud Service'],
        deployment_model: url ? 'Cloud/Web Application' : 'Desktop Application',
        typical_users: 'Business users, IT professionals, and enterprise teams requiring productivity and collaboration tools.',
        data_sensitivity: normalized_residual_risk >= 60 ? 'High' : normalized_residual_risk >= 40 ? 'Medium' : 'Low'
      },
      security_posture_summary: {
        description_usage: `${appName} is a software application used for various business and productivity purposes. It facilitates data processing, collaboration, and workflow management across organizations.`,
        vendor_reputation: `${vendorName || 'The vendor'} has ${url ? 'an established presence in the market' : 'limited publicly available information'}. As with many software providers, security practices vary, and ongoing monitoring of vendor security posture is recommended. Traditional corporate certifications and compliance frameworks should be verified independently.`,
        cve_trends: `Like most widely deployed software, ${appName} may have a history of security vulnerabilities. Common themes in application security include authentication bypass, injection vulnerabilities, access control issues, and data exposure. Regular patching and updates are critical to maintaining security posture.`,
        incidents_abuse_signals: `No major public security incidents have been identified in this preliminary assessment. However, the application's handling of user credentials and sensitive data poses inherent risks. If an end-user's system is compromised, stored credentials or session tokens could be exfiltrated, granting attackers unauthorized access.`,
        data_handling_compliance: `As a software application, ${appName} should support compliance requirements through proper data handling practices. Support for encryption in transit and at rest, audit logging, and access controls are essential for meeting regulatory requirements such as GDPR, HIPAA, or SOC 2. Independent verification of compliance claims is recommended.`,
        deployment_admin_controls: `For individual users, controls are limited to application-level security settings and keeping the software updated. In an enterprise environment, centralized management capabilities, policy enforcement, and integration with security monitoring tools are important considerations. Organizations should implement defense-in-depth strategies including network segmentation, endpoint protection, and regular security assessments.`,
        overall_assessment: `${appName} presents a ${risk_level.toLowerCase()}-risk profile based on current information. While the application serves legitimate business needs, organizations should implement appropriate security controls, maintain current patches, monitor for security advisories, and ensure proper configuration management. Regular security reviews and vendor assessments are recommended.`
      },
      safer_alternatives: [
        {
          name: 'Enterprise Solution A',
          vendor: 'Major Security Vendor',
          category: 'Enterprise Security Platform',
          website: 'https://example-enterprise-a.com',
          rationale: 'Offers enterprise-grade security controls with SOC 2 Type II certification, comprehensive audit logging, SSO integration, and dedicated security team. Provides enhanced visibility and control over data handling with regular third-party security assessments.'
        },
        {
          name: 'Secure Alternative B',
          vendor: 'Trusted Provider',
          category: 'Secure Productivity Suite',
          website: 'https://example-alternative-b.com',
          rationale: 'Features built-in encryption, zero-trust architecture, and compliance with major regulatory frameworks. Includes automated security updates, advanced threat protection, and integration with enterprise security information and event management (SIEM) systems.'
        },
        {
          name: 'Open Source Option C',
          vendor: 'Community Project',
          category: 'Self-Hosted Solution',
          website: 'https://example-opensource-c.org',
          rationale: 'Provides full control over deployment and data residency with transparent source code for security review. Active security community, regular updates, and ability to customize security controls to organizational requirements. Suitable for organizations with strong internal security capabilities.'
        }
      ],
      citations: [
        {
          id: '[1]',
          title: `${appName} Security Overview`,
          url: url || 'https://example.com/security',
          source_type: 'vendor',
          note: `Official security documentation and practices for ${appName}, including compliance certifications and security architecture.`
        },
        {
          id: '[2]',
          title: 'NVD - National Vulnerability Database',
          url: 'https://nvd.nist.gov/',
          source_type: 'cve_database',
          note: 'The National Vulnerability Database provides comprehensive vulnerability data, enabling security automation and compliance tracking for software applications.'
        },
        {
          id: '[3]',
          title: 'NIST Cybersecurity Framework',
          url: 'https://www.nist.gov/cyberframework',
          source_type: 'framework',
          note: 'Industry-standard framework for improving critical infrastructure cybersecurity, used to assess organizational security posture and risk management practices.'
        },
        {
          id: '[4]',
          title: 'OWASP Top 10 Security Risks',
          url: 'https://owasp.org/www-project-top-ten/',
          source_type: 'research',
          note: 'Comprehensive list of the most critical web application security risks, used to evaluate common vulnerabilities in modern software applications.'
        }
      ]
    }
  };
};

export default function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedReport = reports.find((r) => r.id === selectedReportId);

  const handleGenerateReport = async (
    appName: string,
    vendorName?: string,
    url?: string,
    additionalInfo?: string
  ) => {
    setIsGenerating(true);
    setError(null);

    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      const newReport = generateMockReport(appName, vendorName, url, additionalInfo);

      setReports((prev) => [newReport, ...prev]);
      setSelectedReportId(newReport.id);
    } catch (err) {
      console.error('Error generating report:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectReport = (report: Report) => {
    setSelectedReportId(report.id);
    setError(null);
  };

  const handleGoToLanding = () => {
    setSelectedReportId(null);
    setError(null);
  };

  const handleRegenerateReport = async (additionalInfo: string) => {
    if (!selectedReport) return;

    setIsGenerating(true);
    setError(null);

    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      const updatedReport = generateMockReport(
        selectedReport.appName,
        selectedReport.vendorName,
        selectedReport.url,
        additionalInfo
      );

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
      <Sidebar reports={reports} onSelectReport={handleSelectReport} selectedReportId={selectedReportId} />
      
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
          ) : selectedReport ? (
            <ReportView report={selectedReport} onRegenerateReport={handleRegenerateReport} />
          ) : (
            <LandingPage onGenerateReport={handleGenerateReport} />
          )}
        </div>
      </div>
    </div>
  );
}
