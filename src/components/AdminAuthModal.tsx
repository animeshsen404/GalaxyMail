import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { loginWithCredentials, logoutAdminSession } from '../services/adminStore';
import type { AdminUser } from '../types/galaxyMail';
import { DEMO_ADMIN_CREDENTIALS } from '../utils/galaxyMailLogic';

interface AdminAuthModalProps {
  isOpen: boolean;
  currentUser: AdminUser | null;
  onClose: () => void;
  onAuthSuccess: (user: AdminUser) => void;
  onSignedOut: () => void;
  onSuccessNavigate: () => void;
}

export function AdminAuthModal({
  isOpen,
  currentUser,
  onClose,
  onAuthSuccess,
  onSignedOut,
  onSuccessNavigate,
}: AdminAuthModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFillDemo = () => {
    setIdentifier(DEMO_ADMIN_CREDENTIALS.username);
    setPassword(DEMO_ADMIN_CREDENTIALS.password);
    setErrorMessage(null);
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const user = await loginWithCredentials(identifier, password);
      onAuthSuccess(user);
      setPassword('');
      onClose();
      onSuccessNavigate();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to sign in.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    await logoutAdminSession();
    onSignedOut();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161928]/85 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-md border border-[#E2DAC3] bg-[#FFFBEF] p-6 text-[#181C2E] shadow-xl sm:p-7 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#A59B22]/50 bg-[#161928] text-[#D4C84A]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="admin-auth-modal-title"
                className="font-display text-xl font-semibold"
              >
                Admin Portal Sign-In
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin login modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#DED6C1] text-[#4A4D5A] transition-colors hover:bg-[#F3EDE0] hover:text-[#181C2E] dark:border-[#2F3550] dark:text-[#C5C8D8] dark:hover:bg-[#262B42]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
          Sign in with your administrator username or email and password to manage
          dashboard screenshots, pricing plans, products, and portal users.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-sm border border-red-300 bg-red-50 p-3 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {currentUser ? (
          <div className="mt-5 space-y-3 rounded-sm border border-[#DED6C1] bg-white p-4 dark:border-[#2F3550] dark:bg-[#161928]">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Signed in as @{currentUser.username} ({currentUser.email})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSuccessNavigate();
                }}
                className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
              >
                Open Admin Console
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
            <div className="rounded-sm border border-[#DED6C1] bg-white p-3.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#736A0E] uppercase dark:text-[#D4C84A]">
                  Seeded Demo Login
                </span>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#A59B22]/60 bg-[#FFFBEF] px-2.5 py-1 font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:bg-[#1D2134] dark:text-[#D4C84A]"
                >
                  <KeyRound className="h-3 w-3" aria-hidden="true" />
                  <span>Fill Demo Credentials</span>
                </button>
              </div>
              <p className="font-mono mt-2 text-[11px] text-[#4A4D5A] dark:text-[#C5C8D8]">
                User: <strong className="text-[#181C2E] dark:text-white">{DEMO_ADMIN_CREDENTIALS.username}</strong>{' '}
                or {DEMO_ADMIN_CREDENTIALS.email}
              </p>
              <p className="font-mono mt-0.5 text-[11px] text-[#4A4D5A] dark:text-[#C5C8D8]">
                Pass: <strong className="text-[#181C2E] dark:text-white">{DEMO_ADMIN_CREDENTIALS.password}</strong>
              </p>
            </div>

            <div>
              <label
                htmlFor="modal-admin-identifier"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Username or Email
              </label>
              <input
                id="modal-admin-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin or sharspireanimesh@gmail.com"
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-admin-password"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="modal-admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-sm border border-[#DED6C1] bg-white py-2 pr-10 pl-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#646775] hover:text-[#181C2E] dark:text-[#A0A5B8] dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="gm-btn inline-flex w-full whitespace-nowrap items-center justify-center gap-2 rounded-sm border border-[#A59B22] bg-[#181C2E] px-5 py-3 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928] dark:hover:bg-[#C9BE36]"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Admin Portal'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
