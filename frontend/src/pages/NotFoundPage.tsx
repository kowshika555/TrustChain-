import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { StatePanel } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="py-12">
      <StatePanel
        kind="error"
        title="Page not found"
        description="The requested route does not exist in TrustChain."
        action={
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-cyber-cyan/70 bg-cyber-cyan px-4 py-2 text-sm font-semibold text-bg hover:bg-[#33ddff]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Return home
          </Link>
        }
      />
    </div>
  );
}
