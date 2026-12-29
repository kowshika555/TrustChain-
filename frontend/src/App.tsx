import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AuthProvider } from './lib/auth';
import { MotionPreferencesProvider } from './lib/motion';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { ModulePage } from './pages/ModulePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  return (
    <MotionPreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<LandingPage />} />

              <Route path="/auth" element={<AuthPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <ModulePage
                      eyebrow="Workspace"
                      title="User Dashboard"
                      description="Personal overview of your URL scans, submitted threat reports, and recent verification updates."
                      phase={7}
                      stateKind="empty"
                      stateTitle="No user activity available"
                      stateDescription="Real scan counts, report statuses, and recent alerts will appear here once Phases 4–7 are connected."
                      plannedItems={[
                        'Recent URL scans with Safe, Suspicious, Malicious, or Partial badges',
                        'Submitted report status tracker',
                        'Quick actions for scanning and reporting',
                        'Honest empty states when no activity exists',
                      ]}
                    />
                  </ProtectedRoute>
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
                  <ProtectedRoute>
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
                  </ProtectedRoute>
                }
              />

              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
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
                  </ProtectedRoute>
                }
              />

              <Route
                path="/ai-evidence"
                element={
                  <ProtectedRoute>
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
                  </ProtectedRoute>
                }
              />

              <Route
                path="/organization"
                element={
                  <ProtectedRoute allowedRoles={['organization', 'super_admin']}>
                    <ModulePage
                      eyebrow="Organization Portal"
                      title="Organization Dashboard"
                      description="Scoped view of members, shared intelligence, report statuses, and trends for your organization only."
                      phase={7}
                      stateKind="empty"
                      stateTitle="Organization analytics arrive in Phase 7"
                      stateDescription="Your role is verified on the server (/api/v1/organization/*). Member analytics and shared threat feeds will populate in Phase 7."
                      plannedItems={[
                        'Strict backend tenant isolation per organization',
                        'Member directory and role overview',
                        'Shared verified threat intelligence feed',
                        'Report status breakdown and time-series trends',
                      ]}
                    />
                  </ProtectedRoute>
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
                  <ProtectedRoute allowedRoles={['super_admin']}>
                    <ModulePage
                      eyebrow="Administration"
                      title="Super Admin Dashboard"
                      description="Manage users and organizations, assign roles, moderate threat reports, inspect integration health, and review audit logs."
                      phase={7}
                      stateKind="empty"
                      stateTitle="Admin UI arrives in Phase 7"
                      stateDescription="Server-side Super Admin endpoints (/api/v1/admin/*) are active and protected now. The management dashboard UI will be built in Phase 7."
                      plannedItems={[
                        'User & organization directory with server-enforced RBAC',
                        'Threat report moderation queue',
                        'Live health checks for MongoDB, ML model, VirusTotal, AbuseIPDB, and Sepolia RPC',
                        'Searchable security & verification audit log',
                      ]}
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AuthProvider>
    </MotionPreferencesProvider>
  );
}

export default App;
