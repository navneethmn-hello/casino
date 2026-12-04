import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import { registerAccount, signInAccount } from '../lib/api';
import type { ActiveRoundView, PlayerProfile } from '../shared/types';
import {
  validateAuthFields,
  type AuthField,
  type FieldValidationIssue,
} from '../shared/validation';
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

type AuthFieldErrorMap = Partial<
  Record<AuthField, FieldValidationIssue<AuthField>>
>;

export function AuthModal({
  mode,
  onClose,
  onSwitchMode,
  onAuthenticated,
}: AuthModalProps) {
  const { era } = useEra();
  const { pinValidationRoast, clearValidationRoast, announceFormSuccess } =
    usePip();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrorMap>({});
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const usernameRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);
  const succeededRef = useRef(false);

  useEffect(() => {
    usernameRef.current?.focus({ preventScroll: true });
    return () => {
      if (!succeededRef.current) {
        clearValidationRoast();
      }
    };
  }, [clearValidationRoast]);

  const focusField = (field: AuthField) => {
    window.requestAnimationFrame(() => {
      if (field === 'username') {
        usernameRef.current?.focus({ preventScroll: true });
      } else {
        passwordRef.current?.focus({ preventScroll: true });
      }
    });
  };

  const recheckFlaggedField = (
    editedField: AuthField,
    nextUsername: string,
    nextPassword: string
  ) => {
    if (!fieldErrors[editedField]) return;
    const result = validateAuthFields({
      mode,
      username: nextUsername,
      password: nextPassword,
    });
    const stillInvalid = result.issues.find((i) => i.field === editedField);
    if (stillInvalid) return;

    const remaining: AuthFieldErrorMap = {};
    const remainingOrdered: FieldValidationIssue<AuthField>[] = [];
    for (const issue of result.issues) {
      if (issue.field !== editedField && fieldErrors[issue.field]) {
        remaining[issue.field] = issue;
        remainingOrdered.push(issue);
      }
    }

    setFieldErrors(remaining);
    if (remainingOrdered.length > 0) {
      pinValidationRoast(remainingOrdered[0].roast);
    } else {
      clearValidationRoast();
    }
  };

  const handleUsernameChange = (value: string) => {
    setUsername(value);
    setConnectionError(null);
    if (fieldErrors.username) {
      recheckFlaggedField('username', value, password);
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setConnectionError(null);
    if (fieldErrors.password) {
      recheckFlaggedField('password', username, value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    setConnectionError(null);

    const validation = validateAuthFields({ mode, username, password });
    if (!validation.valid) {
      const map: AuthFieldErrorMap = {};
      for (const issue of validation.issues) {
        map[issue.field] = issue;
      }
      setFieldErrors(map);
      const first = validation.issues[0];
      pinValidationRoast(first.roast);
      focusField(first.field);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await registerAccount(
          validation.cleanUsername,
          validation.rawPassword
        );
        succeededRef.current = true;
        announceFormSuccess(
          'Fresh badge minted—1,000 chips stacked and ready at the tables.'
        );
        onAuthenticated(res.player, res.activeRound, true);
      } else {
        const res = await signInAccount(
          validation.cleanUsername,
          validation.rawPassword
        );
        succeededRef.current = true;
        announceFormSuccess(
          'Welcome back to Afterhours. Your chip stack is right where you left it.'
        );
        onAuthenticated(res.player, res.activeRound, false);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Authentication failed.';
      // Never repeat password text; route server roast cleanly into Pip SMUG
      pinValidationRoast(message);
      if (
        message.toLowerCase().includes('username') ||
        message.toLowerCase().includes('seat name')
      ) {
        setFieldErrors({
          username: {
            field: 'username',
            roast: message,
            hint: 'Try a different username.',
          },
        });
        focusField('username');
      } else {
        setConnectionError(message);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl ah-card border p-5 sm:p-6 shadow-2xl">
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg ah-text-muted hover:opacity-80 cursor-pointer shrink-0"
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

        <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-username"
                className="block text-xs font-medium ah-text-muted"
              >
                Username <span className="text-rose-500">*</span>
              </label>
              <span
                id="auth-username-hint"
                className="text-[11px] font-mono-num ah-text-muted"
              >
                2–24 chars (a–z, 0–9, _ -)
              </span>
            </div>
            <input
              ref={usernameRef}
              id="auth-username"
              type="text"
              autoComplete="username"
              value={username}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={
                fieldErrors.username
                  ? 'auth-username-error'
                  : 'auth-username-hint'
              }
              onChange={(e) => handleUsernameChange(e.target.value)}
              placeholder="e.g. ace_kiran"
              className={`mt-1.5 h-11 w-full rounded-lg ah-input border px-3.5 text-sm placeholder:opacity-60 focus:outline-none ${
                fieldErrors.username
                  ? 'border-rose-500 focus:border-rose-400'
                  : 'focus:border-[#245CE8]'
              }`}
            />
            {fieldErrors.username && (
              <p
                id="auth-username-error"
                className="mt-1 text-xs font-medium text-rose-400"
              >
                {fieldErrors.username.hint}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium ah-text-muted"
              >
                Password <span className="text-rose-500">*</span>
              </label>
              <span
                id="auth-password-hint"
                className="text-[11px] font-mono-num ah-text-muted"
              >
                6–128 characters
              </span>
            </div>
            <div className="relative mt-1.5">
              {/* Password field strictly isolated from Pip typing listeners and roasts */}
              <input
                ref={passwordRef}
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={
                  mode === 'register' ? 'new-password' : 'current-password'
                }
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password
                    ? 'auth-password-error'
                    : 'auth-password-hint'
                }
                onChange={(e) => handlePasswordChange(e.target.value)}
                placeholder="At least 6 characters"
                className={`h-11 w-full rounded-lg ah-input border pl-3.5 pr-11 text-sm placeholder:opacity-60 focus:outline-none ${
                  fieldErrors.password
                    ? 'border-rose-500 focus:border-rose-400'
                    : 'focus:border-[#245CE8]'
                }`}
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
            {fieldErrors.password && (
              <p
                id="auth-password-error"
                className="mt-1 text-xs font-medium text-rose-400"
              >
                {fieldErrors.password.hint}
              </p>
            )}
          </div>

          {connectionError && (
            <div
              role="alert"
              className="rounded-lg ah-alert-error border px-3.5 py-2.5 text-xs"
            >
              {connectionError}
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

        <div
          className="mt-5 border-t pt-4 text-center text-xs ah-text-muted"
          style={{ borderColor: 'var(--ah-border)' }}
        >
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setFieldErrors({});
                  setConnectionError(null);
                  clearValidationRoast();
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
                  setFieldErrors({});
                  setConnectionError(null);
                  clearValidationRoast();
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
