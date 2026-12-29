import { useState, type FormEvent } from 'react';
import { LogOut, Wallet, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, GlassCard, Input, PageHeader, StatusBadge } from '../components/ui';
import { useAuth, type AuthUser } from '../lib/auth';
import { apiRequest, ApiError } from '../lib/api';
import { useMotionPreferences } from '../lib/motion';
import { formatRoleLabel } from '../lib/utils';

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { reducedMotion, setReducedMotion } = useMotionPreferences();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [emailAlerts, setEmailAlerts] = useState(user?.preferences.notifications.email_alerts ?? true);
  const [reportUpdates, setReportUpdates] = useState(
    user?.preferences.notifications.report_updates ?? true,
  );
  const [criticalOnly, setCriticalOnly] = useState(
    user?.preferences.notifications.critical_threats_only ?? false,
  );
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [walletInput, setWalletInput] = useState(user?.wallet_address ?? '');
  const [walletMsg, setWalletMsg] = useState<string | null>(null);
  const [walletErr, setWalletErr] = useState<string | null>(null);
  const [savingWallet, setSavingWallet] = useState(false);

  if (!user) return null;

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const updated = await apiRequest<AuthUser>('/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          preferences: {
            reduced_motion: reducedMotion,
            notifications: {
              email_alerts: emailAlerts,
              report_updates: reportUpdates,
              critical_threats_only: criticalOnly,
            },
          },
        }),
      });
      setUser(updated);
      setProfileMsg('Profile and preferences saved.');
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    setSavingPw(true);
    try {
      await apiRequest('/profile/password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (err) {
      setPwErr(err instanceof ApiError ? err.message : 'Failed to update password.');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleSaveWallet(e: FormEvent) {
    e.preventDefault();
    setWalletMsg(null);
    setWalletErr(null);
    setSavingWallet(true);
    try {
      const updated = await apiRequest<AuthUser>('/profile/wallet', {
        method: 'PUT',
        body: JSON.stringify({ wallet_address: walletInput.trim() }),
      });
      setUser(updated);
      setWalletMsg('Wallet address linked to your profile.');
    } catch (err) {
      setWalletErr(err instanceof ApiError ? err.message : 'Failed to link wallet.');
    } finally {
      setSavingWallet(false);
    }
  }

  async function handleUnlinkWallet() {
    setWalletMsg(null);
    setWalletErr(null);
    setSavingWallet(true);
    try {
      const updated = await apiRequest<AuthUser>('/profile/wallet', { method: 'DELETE' });
      setUser(updated);
      setWalletInput('');
      setWalletMsg('Wallet unlinked.');
    } catch (err) {
      setWalletErr(err instanceof ApiError ? err.message : 'Failed to unlink wallet.');
    } finally {
      setSavingWallet(false);
    }
  }

  async function handleConnectMetaMask() {
    setWalletErr(null);
    setWalletMsg(null);
    const eth = (window as unknown as { ethereum?: { request: (args: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth) {
      setWalletErr('MetaMask is not detected in this browser. You can paste a 0x address manually.');
      return;
    }
    try {
      const accounts = await eth.request({ method: 'eth_requestAccounts' });
      if (accounts[0]) {
        setWalletInput(accounts[0]);
        setWalletMsg('MetaMask account detected. Click "Link wallet" to save it to your profile.');
      }
    } catch {
      setWalletErr('MetaMask connection was cancelled or rejected.');
    }
  }

  async function handleSignOut() {
    await logout();
    navigate('/');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account & Security"
        title="Profile & Settings"
        description="Manage your account details, password, Ethereum wallet address, notifications, and motion preferences."
        badge={<StatusBadge tone="cyan" icon="shield-check" label={formatRoleLabel(user.role)} />}
        actions={
          <Button
            variant="danger"
            size="sm"
            icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            onClick={handleSignOut}
          >
            Sign out
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account & preferences */}
        <GlassCard variant="calm" className="space-y-5">
          <div>
            <h2 className="font-heading text-lg font-semibold text-ink-primary">Account Details</h2>
            <p className="text-xs text-ink-secondary">{user.email}</p>
            {user.org_name && (
              <p className="mt-1 text-xs text-cyber-cyan">Organization: {user.org_name}</p>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              id="profile-name"
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />

            <fieldset className="space-y-2.5 rounded-xl border border-ink-secondary/15 bg-bg-secondary/60 p-4">
              <legend className="px-1 text-xs font-semibold text-ink-primary">
                Preferences
              </legend>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>Reduced motion (accessibility)</span>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                  className="h-4 w-4 accent-[#00D4FF]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>Email security alerts</span>
                <input
                  type="checkbox"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="h-4 w-4 accent-[#00D4FF]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>Threat report status updates</span>
                <input
                  type="checkbox"
                  checked={reportUpdates}
                  onChange={(e) => setReportUpdates(e.target.checked)}
                  className="h-4 w-4 accent-[#00D4FF]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>Critical threats only</span>
                <input
                  type="checkbox"
                  checked={criticalOnly}
                  onChange={(e) => setCriticalOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#00D4FF]"
                />
              </label>
            </fieldset>

            {profileMsg && (
              <p className="flex items-center gap-1.5 text-xs text-cyber-safe">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {profileMsg}
              </p>
            )}
            {profileErr && <p className="text-xs text-cyber-threat">{profileErr}</p>}

            <Button type="submit" loading={savingProfile}>
              Save profile
            </Button>
          </form>
        </GlassCard>

        {/* Password & wallet */}
        <div className="space-y-6">
          <GlassCard variant="calm" className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-ink-primary">Change Password</h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                id="pw-current"
                label="Current password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                id="pw-new"
                label="New password"
                type="password"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              {pwMsg && <p className="text-xs text-cyber-safe">{pwMsg}</p>}
              {pwErr && <p className="text-xs text-cyber-threat">{pwErr}</p>}
              <Button type="submit" variant="secondary" loading={savingPw}>
                Update password
              </Button>
            </form>
          </GlassCard>

          <GlassCard variant="calm" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-ink-primary">
                Wallet Connection
              </h2>
              <Button
                variant="outline"
                size="sm"
                icon={<Wallet className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={handleConnectMetaMask}
              >
                Detect MetaMask
              </Button>
            </div>
            <form onSubmit={handleSaveWallet} className="space-y-4">
              <Input
                id="wallet-address"
                label="Ethereum address (Sepolia)"
                mono
                placeholder="0x..."
                value={walletInput}
                onChange={(e) => setWalletInput(e.target.value)}
                required
              />
              {walletMsg && <p className="text-xs text-cyber-safe">{walletMsg}</p>}
              {walletErr && <p className="text-xs text-cyber-threat">{walletErr}</p>}
              <div className="flex flex-wrap items-center gap-2.5">
                <Button type="submit" loading={savingWallet}>
                  Link wallet
                </Button>
                {user.wallet_address && (
                  <Button
                    type="button"
                    variant="ghost"
                    loading={savingWallet}
                    onClick={handleUnlinkWallet}
                  >
                    Unlink
                  </Button>
                )}
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
