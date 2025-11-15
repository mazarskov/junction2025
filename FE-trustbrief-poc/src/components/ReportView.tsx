import { useState } from 'react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import {
  Mail,
  Download,
  AlertCircle,
  Shield,
  Info,
  RefreshCw,
  X,
  ExternalLink,
  TrendingUp,
  Users,
  FileText,
  CheckCircle2,
  AlertTriangle,
  HelpCircle
} from 'lucide-react';
import type { Report } from '../App';

interface ReportViewProps {
  report: Report;
  onRegenerateReport: (additionalInfo: string) => void;
}

export function ReportView({ report, onRegenerateReport }: ReportViewProps) {
  const [showAdditionalInfo, setShowAdditionalInfo] = useState(false);
  const [additionalInfoText, setAdditionalInfoText] = useState('');
  console.log('ReportView received report:', report);
  const handleSendEmail = () => {
    console.log('Sent to email:', {
      reportId: report.id,
      appName: report.appName,
      timestamp: report.timestamp
    });
    alert('Report sent to email (check console)');
  };

  const handleDownloadPDF = () => {
    console.log('Downloaded as PDF:', {
      reportId: report.id,
      appName: report.appName,
      timestamp: report.timestamp
    });
    alert('Report downloaded as PDF (check console)');
  };

  const handleRegenerate = () => {
    if (!additionalInfoText.trim()) return;
    onRegenerateReport(additionalInfoText);
    setAdditionalInfoText('');
    setShowAdditionalInfo(false);
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel.toLowerCase()) {
      case 'low':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-300';
    }
  };

  const getRiskScoreColor = (risk: number) => {
    if (risk >= 60) return 'text-red-500';
    if (risk >= 40) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getDataSensitivityColor = (sensitivity: string) => {
    switch (sensitivity.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-300';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">

      {/* Report Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-neutral-100 mb-2">{report.content.resolved_entity.product_name}</h1>
            <div className="space-y-1">
              <p className="text-neutral-400">
                Vendor: {report.content.resolved_entity.vendor_name}
              </p>
              {report.content.resolved_entity.official_website && (
                <a
                  href={report.content.resolved_entity.official_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1"
                >
                  {report.content.resolved_entity.official_website}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <p className="text-neutral-500">
                Generated: {report.timestamp.toLocaleString()}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-neutral-400">Confidence:</span>
                <Badge variant="outline" className="bg-emerald-900/30 text-emerald-400 border-emerald-700">
                  {report.content.resolved_entity.entity_confidence}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Risk Metrics Grid */}
      <div className="mb-6">
        <Card className="bg-neutral-800 border-neutral-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <div className="text-neutral-400">Risk Level</div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                      <HelpCircle className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-sm bg-neutral-800 border-neutral-700 text-neutral-100">
                    <div className="space-y-1 font-mono">
                      <div>inherent_risk = likelihood × impact</div>
                      <div>residual_risk = inherent_risk × (1 - control_effectiveness)</div>
                      <div>normalized_residual_risk = residual_risk × 4</div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className={`${getRiskScoreColor(report.content.normalized_residual_risk)} mb-2`}>
              {report.content.normalized_residual_risk.toFixed(1)} / 100
            </div>
            <Badge className={getRiskColor(report.content.risk_level)} variant="outline">
              {report.content.risk_level} Risk
            </Badge>
          </CardContent>
        </Card>
      </div>
      {/* Classification */}
      <Card className="mb-6 bg-neutral-800 border-neutral-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neutral-100">
            <Shield className="h-5 w-5" />
            Application Classification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-neutral-400 mb-2">Primary Category</div>
              <Badge variant="outline" className="bg-neutral-700 text-neutral-200 border-neutral-600">
                {report.content.classification.primary_category}
              </Badge>
            </div>
            <div>
              <div className="text-neutral-400 mb-2">Data Sensitivity</div>
              <Badge className={getDataSensitivityColor(report.content.classification.data_sensitivity)} variant="outline">
                {report.content.classification.data_sensitivity}
              </Badge>
            </div>
          </div>
          
          <div>
            <div className="text-neutral-400 mb-2">Secondary Categories</div>
            <div className="flex flex-wrap gap-2">
              {report.content.classification.secondary_categories.map((cat, index) => (
                <Badge key={index} variant="outline" className="bg-neutral-700 text-neutral-300 border-neutral-600">
                  {cat}
                </Badge>
              ))}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-neutral-400 mb-1">Deployment Model</div>
              <div className="text-neutral-200">{report.content.classification.deployment_model}</div>
            </div>
            <div>
              <div className="text-neutral-400 mb-1">Typical Users</div>
              <div className="text-neutral-200">{report.content.classification.typical_users}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk Factors */}
      <Card className="mb-6 bg-neutral-800 border-neutral-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neutral-100">
            <TrendingUp className="h-5 w-5" />
            Risk Factors
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="text-neutral-400">Likelihood</div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                        <HelpCircle className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm bg-neutral-800 border-neutral-700 text-neutral-100">
                      <div className="space-y-1 font-mono">
                        <div>How likely is it that this application could be successfully attacked or exploited?</div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              <div className="text-neutral-100">{report.content.likelihood} / 5</div>
            </div>
            <div className="space-y-1">
              <div className="text-neutral-400">Impact</div>
                  <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                        <HelpCircle className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm bg-neutral-800 border-neutral-700 text-neutral-100">
                      <div className="space-y-1 font-mono">
                        <div>How severe would the consequences be if this application were compromised?</div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              <div className="text-neutral-100">{report.content.impact} / 5</div>
            </div>
            <div className="space-y-1">
              <div className="text-neutral-400">Control Effectiveness</div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                        <HelpCircle className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm bg-neutral-800 border-neutral-700 text-neutral-100">
                      <div className="space-y-1 font-mono">
                        <div>How strong and comprehensive are the existing security controls protecting this application?</div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              <div className="text-neutral-100">{(report.content.control_effectiveness * 100).toFixed(0)}%</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk Rationale */}
      <Card className="mb-6 bg-neutral-800 border-neutral-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neutral-100">
            <FileText className="h-5 w-5" />
            Risk Assessment Rationale
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="text-neutral-200 mb-2">Likelihood Analysis</h4>
            <p className="text-neutral-300">{report.content.rationale.likelihood}</p>
          </div>
          <Separator className="bg-neutral-700" />
          <div>
            <h4 className="text-neutral-200 mb-2">Impact Analysis</h4>
            <p className="text-neutral-300">{report.content.rationale.impact}</p>
          </div>
          <Separator className="bg-neutral-700" />
          <div>
            <h4 className="text-neutral-200 mb-2">Control Effectiveness Analysis</h4>
            <p className="text-neutral-300">{report.content.rationale.control_effectiveness}</p>
          </div>
        </CardContent>
      </Card>



      {/* Security Posture Summary */}
      <Card className="mb-6 bg-neutral-800 border-neutral-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neutral-100">
            <Shield className="h-5 w-5 text-emerald-500" />
            Security Posture Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <Info className="h-4 w-4" />
              Description & Usage
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.description_usage}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Vendor Reputation
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.vendor_reputation}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              CVE Trends
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.cve_trends}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Incidents & Abuse Signals
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.incidents_abuse_signals}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Data Handling & Compliance
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.data_handling_compliance}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div>
            <h4 className="text-neutral-200 mb-2 flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Deployment & Admin Controls
            </h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.deployment_admin_controls}</p>
          </div>
          
          <Separator className="bg-neutral-700" />
          
          <div className="bg-neutral-900 rounded-lg p-4 border border-neutral-700">
            <h4 className="text-neutral-200 mb-2">Overall Assessment</h4>
            <p className="text-neutral-300">{report.content.security_posture_summary.overall_assessment}</p>
          </div>
        </CardContent>
      </Card>

      {/* Safer Alternatives */}
      {report.content.safer_alternatives && report.content.safer_alternatives.length > 0 && (
        <Card className="mb-6 bg-neutral-800 border-neutral-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neutral-100">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Safer Alternatives
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.content.safer_alternatives.map((alt, index) => (
              <div key={index} className="bg-neutral-900 rounded-lg p-4 border border-neutral-700">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="text-neutral-100">{alt.name}</h4>
                    <p className="text-neutral-400">{alt.vendor}</p>
                  </div>
                  <Badge variant="outline" className="bg-emerald-900/30 text-emerald-400 border-emerald-700">
                    {alt.category}
                  </Badge>
                </div>
                <p className="text-neutral-300 mb-2">{alt.rationale}</p>
                <a
                  href={alt.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1"
                >
                  {alt.website}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Citations */}
      {report.content.citations && report.content.citations.length > 0 && (
        <Card className="mb-8 bg-neutral-800 border-neutral-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neutral-100">
              <FileText className="h-5 w-5" />
              Citations & References
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.content.citations.map((citation, index) => (
              <div key={index} className="bg-neutral-900 rounded-lg p-3 border border-neutral-700">
                <div className="flex items-start gap-3">
                  <span className="text-emerald-500 shrink-0">{citation.id}</span>
                  <div className="flex-1">
                    <h4 className="text-neutral-200 mb-1">{citation.title}</h4>
                    <a
                      href={citation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1 mb-1 break-all"
                    >
                      {citation.url}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="bg-neutral-800 text-neutral-400 border-neutral-600">
                        {citation.source_type}
                      </Badge>
                    </div>
                    {citation.note && (
                      <p className="text-neutral-400 mt-2">{citation.note}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Separator className="my-8 bg-neutral-700" />

      {/* Action Buttons */}
      <div className="flex gap-4 justify-center pb-8">
              {/* Additional Info Section */}
      {!showAdditionalInfo ? (
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => setShowAdditionalInfo(true)}
            className="gap-2 border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            <Info className="h-4 w-4" />
            Provide Additional Information
          </Button>
        </div>
      ) : (
        <Card className="mb-6 bg-neutral-800 border-neutral-700">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <Textarea
                placeholder="Enter additional information to refine the report..."
                value={additionalInfoText}
                onChange={(e) => setAdditionalInfoText(e.target.value)}
                rows={4}
                className="bg-neutral-900 border-neutral-700 text-neutral-100 placeholder:text-neutral-500"
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleRegenerate}
                  disabled={!additionalInfoText.trim()}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Re-generate Report
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAdditionalInfo(false);
                    setAdditionalInfoText('');
                  }}
                  className="gap-2 border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
        <Button onClick={handleSendEmail} variant="outline" className="gap-2 border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-100">
          <Mail className="h-4 w-4" />
          Send as Email
        </Button>
        <Button onClick={handleDownloadPDF} variant="outline" className="gap-2 border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-100">
          <Download className="h-4 w-4" />
          Download as PDF
        </Button>
      </div>
    </div>
  );
}