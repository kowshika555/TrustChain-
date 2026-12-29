import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { MotionPreferencesProvider } from './lib/motion';
import { LandingPage } from './pages/LandingPage';
import { ModulePage } from './pages/ModulePage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <MotionPreferencesProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route
              path="/auth"
              element={
                <ModulePage
                  eyebrow="Authentication"
                  title="Login & Registration"
                  description="Sign in to your TrustChain account or register a standard User or Organization account. Super Admin accounts are created only via a server-side seed script."
                  phase={3}
                  stateKind="unconfigured"
                  stateTitle="Authentication backend not connected yet"
                  stateDescription="FastAPI JWT authentication, password hashing, rate limiting, and server-side RBAC will be implemented in Phase 3."
                  plannedItems={[
                    'Registration for User & Organization roles only (never Super Admin)',
                    'Password hashing, JWT access tokens, and login rate limiting',
                    'Server-side and client-side role-based route guards',
                    'Accessible login and registration forms with inline validation',
                  ]}
                />
              }
            />
            <Route path="/login" element={<Navigate to="/auth" replace />} />
            <Route path="/register" element={<Navigate to="/auth" replace />} />

            <Route
              path="/dashboard"
              element={
                <ModulePage
                  eyebrow="Workspace"
                  title="User Dashboard"
                  description="Personal overview of your URL scans, submitted threat reports, and recent verification updates."
                  phase={7}
                  stateKind="empty"
                  stateTitle="No user activity available"
                  stateDescription="Real scan counts, report statuses, and recent alerts will appear here once authenticated endpoints are connected."
                  plannedItems={[
                    'Recent URL scans with Safe, Suspicious, Malicious, or Partial badges',
                    'Submitted report status tracker',
                    'Quick actions for scanning and reporting',
                    'Honest empty states when no activity exists',
                  ]}
                />
              }
            />

            <Route
              path="/scanner"
              element={
                <ModulePage
                  eyebrow="Threat Analysis"
                  title="URL Scanner"
                  description="Validate a URL, run the Random Forest phishing classifier, and enrich with cached VirusTotal and AbuseIPDB results."
                  phase={4}
                  stateKind="unconfigured"
                  stateTitle="Scanner services not connected yet"
                  stateDescription="SSRF-safe URL validation, the trained Random Forest model, and cached external threat feeds will be wired in Phase 4."
                  plannedItems={[
                    'Strict URL validation blocking internal/private network addresses',
                    'Random Forest phishing prediction using URL-computable features only',
                    'Cached VirusTotal and AbuseIPDB lookups with partial-result flags',
                    'Composite risk score, verdict badge, and per-feature reasons',
                  ]}
                />
              }
            />

            <Route
              path="/history"
              element={
                <ModulePage
                  eyebrow="Audit & Records"
                  title="Scan History"
                  description="Search, filter, sort, paginate, and inspect past URL scan results and evidence breakdowns."
                  phase={4}
                  stateKind="empty"
                  stateTitle="No scans recorded yet"
                  stateDescription="Completed scans stored in MongoDB will be searchable and filterable here in Phase 4."
                  plannedItems={[
                    'Search by URL, domain, or verdict',
                    'Filter by Safe, Suspicious, Malicious, or Partial',
                    'Sort by date or risk score with pagination',
                    'Detail drawer displaying full reasons and source statuses',
                  ]}
                />
              }
            />

            <Route
              path="/reports"
              element={
                <ModulePage
                  eyebrow="Intelligence Sharing"
                  title="Threat Reports"
                  description="Submit suspicious URLs, domains, or IP addresses with evidence and track them through verification."
                  phase={5}
                  stateKind="empty"
                  stateTitle="No threat reports submitted yet"
                  stateDescription="Report submission, reviewer approval/rejection with required reasons, and audit trails arrive in Phase 5."
                  plannedItems={[
                    'Submit URL, domain, or IP with description and evidence',
                    'Track submitted, under review, approved, and rejected statuses',
                    'Authorised reviewer actions requiring a decision reason',
                    'Append-only verification audit trail',
                  ]}
                />
              }
            />

            <Route
              path="/ai-evidence"
              element={
                <ModulePage
                  eyebrow="Model Transparency"
                  title="AI Evaluation & Evidence"
                  description="Inspect real Random Forest evaluation metrics, dataset details, confusion matrix, feature importances, and per-scan evidence."
                  phase={7}
                  stateKind="unconfigured"
                  stateTitle="No real model evaluation artifact found"
                  stateDescription="This view reads strictly from the evaluation JSON generated by training on a real public dataset (e.g., PhiUSIIL) in Phase 4."
                  plannedItems={[
                    'Model version and dataset metadata',
                    'Accuracy, precision, recall, and F1 from real evaluation runs',
                    'Interactive confusion matrix and feature importance charts (Recharts)',
                    'Per-scan URL feature evidence breakdown',
                  ]}
                />
              }
            />

            <Route
              path="/organization"
              element={
                <ModulePage
                  eyebrow="Organization Portal"
                  title="Organization Dashboard"
                  description="Scoped view of members, shared intelligence, report statuses, and trends for your organization only."
                  phase={7}
                  stateKind="unconfigured"
                  stateTitle="Organization context requires authentication"
                  stateDescription="Server-side organization isolation and scoped analytics will be available after Phase 3 and Phase 7."
                  plannedItems={[
                    'Strict backend tenant isolation per organization',
                    'Member directory and role overview',
                    'Shared verified threat intelligence feed',
                    'Report status breakdown and time-series trends',
                  ]}
                />
              }
            />

            <Route
              path="/explorer"
              element={
                <ModulePage
                  eyebrow="Ethereum Sepolia"
                  title="Blockchain Explorer"
                  description="Search anchored threat records by report ID, SHA-256 hash, or wallet address, verify hashes on-chain, and open Sepolia Etherscan."
                  phase={6}
                  stateKind="unconfigured"
                  stateTitle="Smart contract not deployed yet"
                  stateDescription="TrustChainRegistry.sol, contract tests, Sepolia deployment script, and MetaMask/Ethers.js integration arrive in Phase 6."
                  plannedItems={[
                    'Hashes and minimal metadata on chain only — zero PII',
                    'Real pending, confirmed, and failed transaction states',
                    'On-chain vs off-chain SHA-256 integrity verification',
                    'Direct links to Sepolia Etherscan transactions',
                  ]}
                />
              }
            />

            <Route
              path="/admin"
              element={
                <ModulePage
                  eyebrow="Administration"
                  title="Super Admin Dashboard"
                  description="Manage users and organizations, assign roles, moderate threat reports, inspect integration health, and review audit logs."
                  phase={7}
                  stateKind="unconfigured"
                  stateTitle="Super Admin access requires seeded credentials"
                  stateDescription="Role management, moderation queues, live health checks, and audit log viewing arrive across Phases 3–7."
                  plannedItems={[
                    'User & organization directory with server-enforced RBAC',
                    'Threat report moderation queue',
                    'Live health checks for MongoDB, ML model, VirusTotal, AbuseIPDB, and Sepolia RPC',
                    'Searchable security & verification audit log',
                  ]}
                />
              }
            />

            <Route
              path="/profile"
              element={
                <ModulePage
                  eyebrow="Account"
                  title="Profile & Settings"
                  description="Manage account details, password, MetaMask wallet connection, notifications, and motion preferences."
                  phase={3}
                  stateKind="unconfigured"
                  stateTitle="Account settings require sign-in"
                  stateDescription="Profile updates, password changes, and wallet linking connect in Phase 3; motion preference toggle is already live in the top bar."
                  plannedItems={[
                    'Account profile and password update',
                    'MetaMask wallet connection & linking',
                    'Notification preferences',
                    'Persistent reduced-motion preference',
                  ]}
                />
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </MotionPreferencesProvider>
  );
}

export default App;
