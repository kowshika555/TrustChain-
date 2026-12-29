import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MotionConfig } from 'framer-motion';

interface MotionPreferencesContextValue {
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  toggleReducedMotion: () => void;
}

const STORAGE_KEY = 'tc_reduced_motion';

const MotionPreferencesContext = createContext<MotionPreferencesContextValue | null>(null);

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'true') return true;
  if (stored === 'false') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function MotionPreferencesProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotionState] = useState<boolean>(getInitialReducedMotion);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
    window.localStorage.setItem(STORAGE_KEY, String(reducedMotion));
  }, [reducedMotion]);

  const value = useMemo<MotionPreferencesContextValue>(
    () => ({
      reducedMotion,
      setReducedMotion: setReducedMotionState,
      toggleReducedMotion: () => setReducedMotionState((prev) => !prev),
    }),
    [reducedMotion],
  );

  return (
    <MotionPreferencesContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionPreferences() {
  const ctx = useContext(MotionPreferencesContext);
  if (!ctx) {
    throw new Error('useMotionPreferences must be used within MotionPreferencesProvider');
  }
  return ctx;
}
