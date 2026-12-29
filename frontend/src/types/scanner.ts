export interface ScanSourceResult {
  status: string;
  score: number | null;
  cached: boolean;
  detail: string;
  model_version?: string | null;
  raw_stats?: Record<string, unknown> | null;
}

export interface ScanReason {
  feature: string;
  severity: string;
  message: string;
}

export interface ScanResult {
  id: string;
  user_id: string | null;
  url: string;
  hostname: string;
  resolved_ip: string | null;
  verdict: 'safe' | 'suspicious' | 'malicious' | 'partial';
  risk_score: number;
  is_partial: boolean;
  missing_sources: string[];
  sources: {
    ml_model: ScanSourceResult;
    virustotal: ScanSourceResult;
    abuseipdb: ScanSourceResult;
    [key: string]: ScanSourceResult;
  };
  reasons: ScanReason[];
  features: Record<string, number>;
  created_at: string;
}

export interface ScanHistoryPage {
  items: ScanResult[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
