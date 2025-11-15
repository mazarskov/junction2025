import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Shield } from 'lucide-react';

interface LandingPageProps {
  onGenerateReport: (
    appName: string,
    vendorName?: string,
    url?: string,
    additionalInfo?: string
  ) => void;
}

export function LandingPage({ onGenerateReport }: LandingPageProps) {
  const [appName, setAppName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [url, setUrl] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate that at least one of app name or URL is filled
    if (!appName.trim() && !url.trim()) {
      setError('Please provide either an Application Name or URL');
      return;
    }
    
    setError('');

    onGenerateReport(
      appName || 'Unknown Application',
      vendorName || undefined,
      url || undefined,
      additionalInfo || undefined
    );

    // Reset form
    setAppName('');
    setVendorName('');
    setUrl('');
    setAdditionalInfo('');
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-900/30 mb-4">
          <Shield className="h-8 w-8 text-emerald-500" />
        </div>
        <h1 className="text-neutral-100 mb-2">Generate Application Trust Brief</h1>
        <p className="text-neutral-400">
          Enter application details to generate a comprehensive security and compliance report
          <br />
          <br />
          (POC Mode so if you run into server issues, most likely my GEMINI Api key hit it's limits, sorry :p)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-3 text-red-400">
            {error}
          </div>
        )}
        
        <div className="space-y-2">
          <Label htmlFor="appName" className="text-neutral-200">
            Application Name
          </Label>
          <Input
            id="appName"
            placeholder="e.g., Customer Portal"
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            className="bg-neutral-800 border-neutral-700 text-neutral-100 placeholder:text-neutral-500"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="url" className="text-neutral-200">
            URL
          </Label>
          <Input
            id="url"
            type="url"
            placeholder="e.g., https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="bg-neutral-800 border-neutral-700 text-neutral-100 placeholder:text-neutral-500"
          />
        </div>
        
        <div className="text-neutral-400 text-center">
          <span className="text-red-400">*</span> At least one of the above fields is required
        </div>

        <div className="space-y-2">
          <Label htmlFor="vendorName" className="text-neutral-200">Vendor Name (Optional)</Label>
          <Input
            id="vendorName"
            placeholder="e.g., Acme Corporation"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            className="bg-neutral-800 border-neutral-700 text-neutral-100 placeholder:text-neutral-500"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="additionalInfo" className="text-neutral-200">Additional Information (Optional)</Label>
          <Textarea
            id="additionalInfo"
            placeholder="Enter any additional context, requirements, or specific areas of concern..."
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            rows={6}
            className="bg-neutral-800 border-neutral-700 text-neutral-100 placeholder:text-neutral-500"
          />
        </div>

        <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" size="lg">
          Generate Trust Brief
        </Button>
      </form>
    </div>
  );
}