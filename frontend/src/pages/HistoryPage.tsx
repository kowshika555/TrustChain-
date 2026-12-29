import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import {
  Button,
  GlassCard,
  PageHeader,
  StatePanel,
  StatusBadge,
  VerdictBadge,
} from '../components/ui';
import { apiRequest, ApiError } from '../lib/api';
import { ScanResultDetails } from './ScannerPage';
import type { ScanHistoryPage, ScanResult } from '../types/scanner';

export function HistoryPage() {
  const [data, setData] = useState<ScanHistoryPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [verdict, setVerdict] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'risk_score'>('created_at');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<ScanResult | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      page_size: '10',
      sort_by: sortBy,
      sort_dir: sortDir,
    });
    if (search.trim()) params.set('search', search.trim());
    if (verdict) params.set('verdict', verdict);

    try {
      const res = await apiRequest<ScanHistoryPage>(`/history?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load scan history.');
    } finally {
      setLoading(false);
    }
  }, [page, search, verdict, sortBy, sortDir]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit & Records"
        title="Scan History"
        description="Search, filter, sort, paginate, and open any past URL scan result stored under your account."
      />

      <GlassCard variant="calm" className="grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search by URL or hostname..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full rounded-xl border border-ink-secondary/25 bg-bg-secondary/90 py-2.5 pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-cyber-cyan focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by verdict"
          value={verdict}
          onChange={(e) => {
            setPage(1);
            setVerdict(e.target.value);
          }}
          className="rounded-xl border border-ink-secondary/25 bg-bg-secondary/90 px-3 py-2.5 text-sm text-ink-primary focus:border-cyber-cyan focus:outline-none"
        >
          <option value="">All verdicts</option>
          <option value="safe">Safe</option>
          <option value="suspicious">Suspicious</option>
          <option value="malicious">Malicious</option>
          <option value="partial">Partial</option>
        </select>

        <select
          aria-label="Sort scans"
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [field, dir] = e.target.value.split(':') as ['created_at' | 'risk_score', 'asc' | 'desc'];
            setPage(1);
            setSortBy(field);
            setSortDir(dir);
          }}
          className="rounded-xl border border-ink-secondary/25 bg-bg-secondary/90 px-3 py-2.5 text-sm text-ink-primary focus:border-cyber-cyan focus:outline-none"
        >
          <option value="created_at:desc">Newest first</option>
          <option value="created_at:asc">Oldest first</option>
          <option value="risk_score:desc">Highest risk first</option>
          <option value="risk_score:asc">Lowest risk first</option>
        </select>
      </GlassCard>

      {loading && (
        <StatePanel
          kind="loading"
          title="Loading scan history"
          description="Fetching your saved scans from the TrustChain API."
        />
      )}

      {!loading && error && (
        <StatePanel kind="error" title="Could not load history" description={error} />
      )}

      {!loading && !error && data && data.items.length === 0 && (
        <StatePanel
          kind="empty"
          title="No matching scans found"
          description="Run a URL scan while signed in, or clear your current search/filter."
        />
      )}

      {!loading && !error && data && data.items.length > 0 && (
        <GlassCard variant="calm" className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-secondary/15 bg-bg-secondary/80 text-xs uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">URL</th>
                  <th className="px-4 py-3 font-medium">Verdict</th>
                  <th className="px-4 py-3 font-medium">Risk</th>
                  <th className="px-4 py-3 font-medium">Coverage</th>
                  <th className="px-4 py-3 font-medium">Scanned</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-secondary/10">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-elevated/40">
                    <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-ink-primary">
                      {item.url}
                    </td>
                    <td className="px-4 py-3">
                      <VerdictBadge verdict={item.verdict} />
                    </td>
                    <td className="tc-mono-value px-4 py-3 text-ink-primary">
                      {item.risk_score.toFixed(1)}
                    </td>
                    <td className="px-4 py-3">
                      {item.is_partial ? (
                        <StatusBadge tone="purple" icon="warn" label="Partial" />
                      ) : (
                        <StatusBadge tone="safe" icon="check" label="Full" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelected(item)}>
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-secondary/15 px-4 py-3 text-xs text-ink-secondary">
            <span>
              Page {data.page} of {data.total_pages} · {data.total} total scans
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={data.page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan detail"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-cyber-cyan/30 bg-bg-secondary p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ink-primary">
                Scan Result Details
              </h2>
              <button
                type="button"
                aria-label="Close scan details"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-ink-secondary/25 p-1.5 text-ink-secondary hover:border-cyber-cyan/50 hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ScanResultDetails result={selected} />
          </div>
        </div>
      )}
    </div>
  );
}
