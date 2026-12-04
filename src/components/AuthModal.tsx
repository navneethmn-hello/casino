import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { registerAccount, signInAccount } from '../lib/api';
import type { ActiveRoundView, PlayerProfile } from '../shared/types';
import { PipMascot } from './PipMascot';

interface AuthModalProps {
  mode: 'login' | 'register';
  onClose: () => void;
  onSwitchMode: (next: 'login' | 'register') => void;
  onAuthenticated: (
    player: PlayerProfile,
    activeRound: ActiveRoundView | null,
    isNewAccount: boolean
  ) => void;
}

export function AuthModal({
  mode,
  onClose,
  onSwitchMode,
  onAuthenticated,
}: AuthModalProps) {
  const { era } = useEra();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await registerAccount(username.trim(), password);
        onAuthenticated(res.player, res.activeRound, true);
      } else {
        const res = await signInAccount(username.trim(), password);
        onAuthenticated(res.player, res.activeRound, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl ah-card border p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-2xl font-extrabold tracking-tight ah-text-strong">
                Afterhours
              </span>
              {era === '2010' && (
                <span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Web 2.0
                </span>
              )}
            </div>
            <h2
              id="auth-modal-title"
              className="mt-1 text-base font-semibold ah-text-muted"
            >
              {mode === 'register'
                ? 'Create your fest account'
                : 'Welcome back to Afterhours'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg ah-text-muted hover:opacity-80 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <PipMascot
            variant="inline"
            overrideLine={
              mode === 'register'
                ? 'Fresh badge gets 1,000 free fest chips. Passwords stay sealed.'
                : 'Back for another round? Your chip stack is right where you left it.'
            }
          />
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="auth-username"
              className="block text-xs font-medium ah-text-muted"
            >
              Username <span className="text-rose-500">*</span>
            </label>
            <input
              id="auth-username"
              type="text"
              autoComplete="username"
              required
              minLength={2}
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. ace_kiran"
              className="mt-1.5 h-11 w-full rounded-lg ah-input border px-3.5 text-sm placeholder:opacity-60 focus:border-[#1475E1] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium ah-text-muted"
            >
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              {/* Password field strictly isolated from Pip typing listeners */}
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={6}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="h-11 w-full rounded-lg ah-input border pl-3.5 pr-11 text-sm placeholder:opacity-60 focus:border-[#1475E1] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md ah-text-muted hover:opacity-80 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg ah-alert-error border px-3.5 py-2.5 text-xs"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-lg ah-btn-primary px-4 text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Working...'
              : mode === 'register'
                ? 'Register & Claim 1,000 Chips'
                : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 border-t pt-4 text-center text-xs ah-text-muted" style={{ borderColor: 'var(--ah-border)' }}>
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('login');
                }}
                className="font-semibold ah-text-strong hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              New to the fest floor?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('register');
                }}
                className="font-semibold ah-text-strong hover:underline cursor-pointer"
              >
                Register for 1,000 chips
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
