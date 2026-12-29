import { useState, type FormEvent } from 'react';
import { AlertTriangle, Cpu, Globe, ScanSearch, ShieldAlert } from 'lucide-react';
import {
  Button,
  GlassCard,
  Input,
  IntegrationBadge,
  PageHeader,
  StatePanel,
  StatusBadge,
  VerdictBadge,
} from '../components/ui';
import { apiRequest, ApiError } from '../lib/api';
import type { IntegrationStatus } from '../types';
import type { ScanResult } from '../types/scanner';

function mapSourceStatus(status: string): { badge: IntegrationStatus; label: string } {
  switch (status) {
    case 'ok':
      return { badge: 'configured', label: 'Live' };
    case 'cached':
      return { badge: 'confirmed', label: 'Cached' };
    case 'rate_limited':
      return { badge: 'degraded', label: 'Rate limited' };
    case 'error':
      return { badge: 'error', label: 'Error' };
    case 'skipped':
      return { badge: 'degraded', label: 'Skipped' };
    default:
      return { badge: 'unconfigured', label: 'Unconfigured' };
  }
}

export function ScanResultDetails({ result }: { result: ScanResult }) {
  const sourceEntries = [
    { key: 'ml_model', title: 'Random Forest Classifier', icon: Cpu },
    { key: 'virustotal', title: 'VirusTotal v3', icon: ShieldAlert },
    { key: 'abuseipdb', title: 'AbuseIPDB v2', icon: Globe },
  ];

  const barColor =
    result.verdict === 'malicious'
      ? 'bg-cyber-threat'
      : result.verdict === 'suspicious'
        ? 'bg-cyber-warn'
        : result.verdict === 'partial'
          ? 'bg-cyber-purple'
          : 'bg-cyber-safe';

  return (
    <div className="space-y-5">
      <GlassCard variant="elevated" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <VerdictBadge verdict={result.verdict} />
              {result.is_partial && (
                <StatusBadge
                  tone="purple"
                  icon="warn"
                  label={`Partial coverage (${result.missing_sources.length} missing)`}
                />
              )}
            </div>
            <p className="mt-2 break-all font-mono text-sm text-ink-primary">{result.url}</p>
            <p className="mt-1 font-mono text-xs text-ink-secondary">
              Host: {result.hostname}
              {result.resolved_ip ? ` · IP: ${result.resolved_ip}` : ' · IP: unresolved'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-ink-secondary">Risk Score</p>
            <p className="tc-mono-value text-3xl font-bold text-ink-primary">
              {result.risk_score.toFixed(1)}
              <span className="text-base font-normal text-ink-secondary">/100</span>
            </p>
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-secondary">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, result.risk_score))}%` }}
          />
        </div>

        {result.is_partial && (
          <div className="flex items-start gap-2.5 rounded-xl border border-cyber-purple/40 bg-cyber-purple/10 p-3 text-xs leading-relaxed text-[#e9d5ff]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-cyber-warn" aria-hidden="true" />
            <p>
              Missing or failed sources:{' '}
              <span className="font-mono">{result.missing_sources.join(', ')}</span>. Incomplete
              scans are never marked Safe by default.
            </p>
          </div>
        )}
      </GlassCard>

      {/* Source cards */}
      <div className="grid gap-3 md:grid-cols-3">
        {sourceEntries.map(({ key, title, icon: Icon }) => {
          const src = result.sources[key];
          if (!src) return null;
          const mapped = mapSourceStatus(src.status);
          return (
            <GlassCard key={key} variant="calm" className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-primary">
                  <Icon className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
                  {title}
                </span>
                <IntegrationBadge status={mapped.badge} label={mapped.label} />
              </div>
              <p className="tc-mono-value text-lg font-semibold text-ink-primary">
                {src.score !== null ? `${src.score.toFixed(1)} / 100` : '—'}
              </p>
              <p className="text-xs leading-relaxed text-ink-secondary">{src.detail}</p>
            </GlassCard>
          );
        })}
      </div>

      {/* Reasons */}
      <GlassCard variant="calm" className="space-y-3">
        <h3 className="font-heading text-base font-semibold text-ink-primary">
          Evidence &amp; Reasons
        </h3>
        {result.reasons.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            No heuristic risk indicators were triggered by the URL structure.
          </p>
        ) : (
          <ul className="space-y-2">
            {result.reasons.map((r, idx) => (
              <li
                key={`${r.feature}-${idx}`}
                className="flex items-start gap-3 rounded-xl border border-ink-secondary/15 bg-bg-secondary/70 px-3.5 py-2.5 text-sm"
              >
                <StatusBadge
                  tone={
                    r.severity === 'high'
                      ? 'threat'
                      : r.severity === 'medium'
                        ? 'warn'
                        : 'cyan'
                  }
                  icon={r.severity === 'high' ? 'shield-alert' : 'warn'}
                  label={r.severity}
                />
                <span className="text-ink-primary">{r.message}</span>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>

      {/* Extracted URL features */}
      <GlassCard variant="calm" className="space-y-3">
        <h3 className="font-heading text-base font-semibold text-ink-primary">
          Extracted URL Features ({Object.keys(result.features).length})
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(result.features).map(([name, val]) => (
            <div
              key={name}
              className="flex items-center justify-between rounded-lg border border-ink-secondary/12 bg-bg-secondary/60 px-3 py-2 text-xs"
            >
              <span className="font-mono text-ink-secondary">{name}</span>
              <span className="tc-mono-value font-semibold text-ink-primary">
                {Number.isInteger(val) ? val : val.toFixed(3)}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

export function ScannerPage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  async function handleScan(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await apiRequest<ScanResult>('/scanner/scan', {
        method: 'POST',
        body: JSON.stringify({ url: url.trim() }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Scan failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Threat Analysis"
        title="URL Scanner"
        description="Analyze a URL with our URL-only Random Forest classifier plus cached VirusTotal and AbuseIPDB lookups. Internal and private addresses are blocked (SSRF protection)."
      />

      <GlassCard variant="calm">
        <form onSubmit={handleScan} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              id="scanner-url"
              label="Target URL (http:// or https://)"
              mono
              required
              placeholder="https://example.com/login"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            size="lg"
            loading={loading}
            icon={<ScanSearch className="h-4 w-4" aria-hidden="true" />}
          >
            Scan URL
          </Button>
        </form>
      </GlassCard>

      {loading && (
        <StatePanel
          kind="loading"
          title="Analyzing URL"
          description="Validating address safety, computing URL features, running Random Forest inference, and checking threat intelligence caches."
        />
      )}

      {error && (
        <StatePanel
          kind="error"
          title="Scan blocked or failed"
          description={error}
        />
      )}

      {!loading && !error && !result && (
        <StatePanel
          kind="empty"
          title="Ready to scan"
          description="Submit an http:// or https:// URL above to inspect its risk score, verdict, source coverage, and extracted URL features."
        />
      )}

      {result && <ScanResultDetails result={result} />}
    </div>
  );
}
