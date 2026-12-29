export type UserRole = 'guest' | 'user' | 'organization' | 'super_admin';

export type VerdictLevel = 'safe' | 'suspicious' | 'malicious' | 'unknown' | 'partial';

export type IntegrationStatus =
  | 'configured'
  | 'unconfigured'
  | 'degraded'
  | 'error'
  | 'pending'
  | 'confirmed'
  | 'failed';

export type ReportStatus = 'submitted' | 'under_review' | 'approved' | 'rejected';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  roles: UserRole[];
  phase?: number;
}
