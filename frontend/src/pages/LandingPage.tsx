import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Blocks,
  Cpu,
  Globe2,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import {
  GlassCard,
  IntegrationBadge,
  StatePanel,
  StatusBadge,
  VerdictBadge,
} from '../components/ui';
import { PHASE_ROUTES } from '../lib/navigation';

const integrations = [
  { name: 'FastAPI Backend', status: 'unconfigured' as const, note: 'Scheduled for Phase 3' },
  { name: 'MongoDB (Docker)', status: 'unconfigured' as const, note: 'Scheduled for Phase 3' },
  { name: 'Random Forest Model', status: 'unconfigured' as const, note: 'Scheduled for Phase 4' },
  { name: 'VirusTotal API', status: 'unconfigured' as const, note: 'Add key to .env in Phase 4' },
  { name: 'AbuseIPDB API', status: 'unconfigured' as const, note: 'Add key to .env in Phase 4' },
  { name: 'Ethereum Sepolia RPC', status: 'unconfigured' as const, note: 'Scheduled for Phase 6' },
];

export function LandingPage() {
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-cyber-cyan/20 bg-bg-secondary/70 p-6 shadow-glow sm:p-10 lg:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyber-cyan/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-cyber-purple/10 blur-3xl"
        />

        <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <StatusBadge
              tone="cyan"
              icon="shield-check"
              label="Midnight Cyber Shell · Phase 2"
            />
            <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              <span className="tc-gradient-text">Decentralised</span>{' '}
              <span className="text-ink-primary">Threat Intelligence &amp; Phishing Defense</span>
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              TrustChain combines URL machine learning, external threat feeds, human verification
              workflows, and immutable Ethereum Sepolia hash records in one unified workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/scanner"
                className="inline-flex items-center gap-2 rounded-xl border border-cyber-cyan/80 bg-cyber-cyan px-5 py-3 text-sm font-semibold text-bg shadow-glow transition-all hover:bg-[#33ddff] hover:shadow-glow-strong"
              >
                <ScanSearch className="h-4 w-4" aria-hidden="true" />
                Open URL Scanner
              </Link>
              <Link
                to="/explorer"
                className="inline-flex items-center gap-2 rounded-xl border border-cyber-cyan/30 bg-bg-elevated/80 px-5 py-3 text-sm font-medium text-ink-primary transition-colors hover:border-cyber-cyan/60"
              >
                <Blocks className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
                Blockchain Explorer
              </Link>
            </div>
          </div>

          {/* Honest placeholder for the Phase 8 3D Globe */}
          <div className="lg:col-span-5">
            <GlassCard variant="elevated" className="relative overflow-hidden text-center">
              <div className="mx-auto mb-4 flex h-28 w-28 items-center justify-center rounded-full border border-cyber-cyan/30 bg-bg/70 shadow-glow">
                <Globe2 className="h-14 w-14 text-cyber-cyan/80" aria-hidden="true" />
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyber-cyan">
                3D Threat Globe Slot
              </p>
              <h2 className="mt-2 font-heading text-lg font-semibold text-ink-primary">
                Live Geolocated Threats Only
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                The rotating Earth (react-globe.gl) will be lazy-loaded here in Phase 8 with
                reduced-motion and non-WebGL fallbacks. No fabricated threat arcs are displayed.
              </p>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Honest integration status board */}
      <section aria-labelledby="integrations-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="integrations-heading" className="font-heading text-xl font-semibold text-ink-primary">
              System &amp; Integration Status
            </h2>
            <p className="text-sm text-ink-secondary">
              No backend or API keys are connected yet — each service is reported accurately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VerdictBadge verdict="safe" />
            <VerdictBadge verdict="suspicious" />
            <VerdictBadge verdict="malicious" />
            <VerdictBadge verdict="partial" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => (
            <GlassCard key={item.name} variant="calm" className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-medium text-ink-primary">{item.name}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">{item.note}</p>
              </div>
              <IntegrationBadge status={item.status} />
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Core pillars */}
      <section aria-labelledby="pillars-heading" className="grid gap-4 md:grid-cols-3">
        <h2 id="pillars-heading" className="sr-only">
          Core Platform Capabilities
        </h2>
        <GlassCard variant="interactive">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyber-cyan/30 bg-cyber-cyan/10 text-cyber-cyan">
            <Cpu className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-lg font-semibold text-ink-primary">
            AI + Threat Intelligence
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            Random Forest phishing URL classifier paired with cached VirusTotal and AbuseIPDB
            lookups, clearly flagging partial results when a source is unavailable.
          </p>
        </GlassCard>

        <GlassCard variant="interactive">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyber-safe/30 bg-cyber-safe/10 text-cyber-safe">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-lg font-semibold text-ink-primary">
            Verified Reporting Workflow
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            Submit URLs, domains, or IPs with supporting evidence. Authorised reviewers approve or
            reject with mandatory reasons and an immutable audit trail.
          </p>
        </GlassCard>

        <GlassCard variant="interactive">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyber-purple/35 bg-cyber-purple/12 text-[#c4b5fd]">
            <Blocks className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-lg font-semibold text-ink-primary">
            On-Chain Hash Integrity
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            Verified reports are anchored on Ethereum Sepolia using SHA-256 hashes and minimal
            metadata only — never personal data.
          </p>
        </GlassCard>
      </section>

      {/* Route directory for Phase 2 preview */}
      <section aria-labelledby="routes-heading" className="space-y-4">
        <div>
          <h2 id="routes-heading" className="font-heading text-xl font-semibold text-ink-primary">
            All 11 Platform Routes
          </h2>
          <p className="text-sm text-ink-secondary">
            Every route is scaffolded with the shared Midnight Cyber shell and awaits its backend
            integration in upcoming phases.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PHASE_ROUTES.map((route) => (
            <Link
              key={route.path}
              to={route.path}
              className="group flex items-center justify-between rounded-xl border border-ink-secondary/15 bg-bg-card/80 px-4 py-3 transition-colors hover:border-cyber-cyan/40 hover:bg-bg-elevated/70"
            >
              <div>
                <p className="text-sm font-medium text-ink-primary group-hover:text-cyber-cyan">
                  {route.name}
                </p>
                <p className="font-mono text-[11px] text-ink-secondary">{route.path}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-ink-secondary/20 bg-bg-secondary px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                  P{route.phase}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-ink-secondary transition-transform group-hover:translate-x-0.5 group-hover:text-cyber-cyan" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Transparent state system preview */}
      <section aria-labelledby="states-heading" className="space-y-4">
        <h2 id="states-heading" className="font-heading text-xl font-semibold text-ink-primary">
          Shared State Components
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <StatePanel
            kind="empty"
            title="No threat records yet"
            description="Empty states replace fake charts and hardcoded statistics until real backend data is loaded."
          />
          <StatePanel
            kind="unconfigured"
            title="External integration unconfigured"
            description="Services without API keys in .env transparently report their unconfigured status."
          />
        </div>
      </section>
    </div>
  );
}
