import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import { GAME_DEFINITIONS, GAME_ORDER } from '../data/games';
import { createClientActionId, createCustomTable } from '../lib/api';
import type { GameType, PublicTable } from '../shared/types';
import {
  TABLE_ROASTS,
  validateCreateTableFields,
  type CreateTableField,
  type FieldValidationIssue,
} from '../shared/validation';
import { PipMascot } from './PipMascot';

interface CreateTableModalProps {
  onClose: () => void;
  onCreated: (table: PublicTable) => Promise<void> | void;
}

type TableFieldErrorMap = Partial<
  Record<CreateTableField, FieldValidationIssue<CreateTableField>>
>;

export function CreateTableModal({ onClose, onCreated }: CreateTableModalProps) {
  const { era } = useEra();
  const {
    trigger,
    isValidationPinned,
    pinValidationRoast,
    clearValidationRoast,
    announceFormSuccess,
  } = usePip();

  const [name, setName] = useState('');
  const [gameType, setGameType] = useState<GameType>('blackjack');
  const [capacityInput, setCapacityInput] = useState('4');
  const [minStake, setMinStake] = useState<10 | 25 | 50>(10);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<TableFieldErrorMap>({});
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const capacityInputRef = useRef<HTMLInputElement | null>(null);
  const stakeGroupRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const submittingRef = useRef(false);
  const succeededRef = useRef(false);
  const submitActionIdRef = useRef<string | null>(null);

  useEffect(() => {
    nameInputRef.current?.focus({ preventScroll: true });
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      if (!succeededRef.current) {
        clearValidationRoast();
      }
    };
  }, [clearValidationRoast]);

  const focusField = (field: CreateTableField) => {
    window.requestAnimationFrame(() => {
      if (field === 'name') {
        nameInputRef.current?.focus({ preventScroll: true });
      } else if (field === 'capacity') {
        capacityInputRef.current?.focus({ preventScroll: true });
      } else if (field === 'minStake') {
        const firstBtn = stakeGroupRef.current?.querySelector('button');
        firstBtn?.focus({ preventScroll: true });
      }
    });
  };

  const recheckFlaggedFields = (
    editedField: CreateTableField,
    nextValues: {
      name: string;
      gameType: GameType;
      capacityRaw: string;
      minStake: 10 | 25 | 50;
    }
  ) => {
    if (!fieldErrors[editedField]) return;

    const result = validateCreateTableFields(nextValues);
    const issueForEdited = result.issues.find((i) => i.field === editedField);

    // If the edited field is still invalid, keep current roast pinned without spamming per keystroke
    if (issueForEdited) {
      return;
    }

    const remaining: TableFieldErrorMap = {};
    const remainingOrdered: FieldValidationIssue<CreateTableField>[] = [];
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

  const handleNameChange = (value: string) => {
    setName(value);
    setConnectionError(null);
    submitActionIdRef.current = null;

    if (fieldErrors.name) {
      recheckFlaggedFields('name', {
        name: value,
        gameType,
        capacityRaw: capacityInput,
        minStake,
      });
      return;
    }

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    if (
      value.trim().length > 0 &&
      !isValidationPinned &&
      Object.keys(fieldErrors).length === 0
    ) {
      typingTimerRef.current = window.setTimeout(() => {
        trigger('typing');
      }, 450);
    }
  };

  const handleCapacityChange = (value: string) => {
    setCapacityInput(value);
    setConnectionError(null);
    submitActionIdRef.current = null;

    if (fieldErrors.capacity) {
      recheckFlaggedFields('capacity', {
        name,
        gameType,
        capacityRaw: value,
        minStake,
      });
    }
  };

  const handleStakeSelect = (val: 10 | 25 | 50) => {
    setMinStake(val);
    setConnectionError(null);
    submitActionIdRef.current = null;

    if (fieldErrors.minStake) {
      recheckFlaggedFields('minStake', {
        name,
        gameType,
        capacityRaw: capacityInput,
        minStake: val,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    setConnectionError(null);

    const validation = validateCreateTableFields({
      name,
      gameType,
      capacityRaw: capacityInput,
      minStake,
    });

    if (!validation.valid) {
      const map: TableFieldErrorMap = {};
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

    if (!submitActionIdRef.current) {
      submitActionIdRef.current = createClientActionId();
    }

    try {
      const res = await createCustomTable({
        name: validation.clean.name,
        gameType: validation.clean.gameType,
        capacity: validation.clean.capacity,
        minStake: validation.clean.minStake,
        clientActionId: submitActionIdRef.current,
      });
      succeededRef.current = true;
      announceFormSuccess(TABLE_ROASTS.successCompliment);
      await onCreated(res.table);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Connection slipped before the table opened. Your entries are safe—try again.';
      const isServerValidation =
        message === TABLE_ROASTS.nameEmpty ||
        message === TABLE_ROASTS.nameTooShort ||
        message === TABLE_ROASTS.nameTooLong ||
        message === TABLE_ROASTS.capacityInvalid ||
        message === TABLE_ROASTS.minStakeInvalid ||
        message === TABLE_ROASTS.gameInvalid;

      if (isServerValidation) {
        pinValidationRoast(message);
      } else {
        setConnectionError(
          `${message} Your entries were kept—press Create Table to retry.`
        );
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
      aria-labelledby="create-table-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl ah-card border p-4 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-table-title"
              className="font-display text-xl font-bold ah-text-strong"
            >
              Open a Custom Table
            </h2>
            <p className="mt-1 text-xs ah-text-muted">
              Visible immediately to every player in the fest lobby.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create table dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg ah-text-muted hover:opacity-80 cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form + Pip Roast Column (always visible together on desktop and phone) */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Pip beside the form on md+, above fields on phone */}
          <div className="md:col-span-5 md:order-2">
            <div className="md:hidden">
              <PipMascot
                variant="inline"
                overrideLine="Pick a sharp table name (3–24 chars), 2–8 seats, and a starting stake."
              />
            </div>
            <div className="hidden md:block">
              <PipMascot
                variant="panel"
                overrideLine="Pick a sharp table name (3–24 chars), 2–8 seats, and a starting stake."
              />
            </div>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="md:col-span-7 md:order-1 space-y-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-table-name"
                  className="block text-xs font-medium ah-text-muted"
                >
                  Table Name
                </label>
                <span
                  id="custom-table-name-hint"
                  className="text-[11px] font-mono-num ah-text-muted"
                >
                  3–24 characters
                </span>
              </div>
              <input
                ref={nameInputRef}
                id="custom-table-name"
                type="text"
                value={name}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name
                    ? 'custom-table-name-error'
                    : 'custom-table-name-hint'
                }
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Midnight Circuit"
                className={`mt-1.5 h-11 w-full rounded-lg ah-input border px-3.5 text-sm placeholder:opacity-60 focus:outline-none ${
                  fieldErrors.name
                    ? 'border-rose-500 focus:border-rose-400'
                    : 'focus:border-[#245CE8]'
                }`}
              />
              {fieldErrors.name && (
                <p
                  id="custom-table-name-error"
                  data-testid="custom-table-name-error"
                  className="mt-1 text-xs font-medium text-rose-400"
                >
                  {fieldErrors.name.hint}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium ah-text-muted">Game</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {GAME_ORDER.map((gid) => {
                  const selected = gameType === gid;
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => {
                        setGameType(gid);
                        submitActionIdRef.current = null;
                      }}
                      className={`h-11 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? era === '2010'
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-[#245CE8] bg-[#245CE8]/20 ah-text-strong'
                          : 'ah-inset ah-text-muted hover:opacity-100'
                      }`}
                    >
                      {GAME_DEFINITIONS[gid].title}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="custom-table-capacity"
                    className="block text-xs font-medium ah-text-muted"
                  >
                    Seats
                  </label>
                  <span
                    id="custom-table-capacity-hint"
                    className="text-[11px] font-mono-num ah-text-muted"
                  >
                    2–8 seats
                  </span>
                </div>
                <input
                  ref={capacityInputRef}
                  id="custom-table-capacity"
                  type="number"
                  inputMode="numeric"
                  value={capacityInput}
                  aria-invalid={Boolean(fieldErrors.capacity)}
                  aria-describedby={
                    fieldErrors.capacity
                      ? 'custom-table-capacity-error'
                      : 'custom-table-capacity-hint'
                  }
                  onChange={(e) => handleCapacityChange(e.target.value)}
                  placeholder="2–8"
                  className={`mt-1.5 h-11 w-full rounded-lg ah-input border px-3 font-mono-num text-sm focus:outline-none ${
                    fieldErrors.capacity
                      ? 'border-rose-500 focus:border-rose-400'
                      : 'focus:border-[#245CE8]'
                  }`}
                />
                {fieldErrors.capacity && (
                  <p
                    id="custom-table-capacity-error"
                    data-testid="custom-table-capacity-error"
                    className="mt-1 text-xs font-medium text-rose-400"
                  >
                    {fieldErrors.capacity.hint}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium ah-text-muted">
                  Minimum Stake
                </span>
                <div
                  ref={stakeGroupRef}
                  className="mt-1.5 grid grid-cols-3 gap-1.5"
                >
                  {([10, 25, 50] as const).map((val) => {
                    const selected = minStake === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleStakeSelect(val)}
                        className={`h-11 rounded-lg border font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? era === '2010'
                              ? 'border-blue-600 bg-blue-50 text-blue-900'
                              : 'border-[#245CE8] bg-[#245CE8]/20 ah-text-strong'
                            : 'ah-inset ah-text-muted hover:opacity-100'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.minStake && (
                  <p
                    id="custom-table-stake-error"
                    className="mt-1 text-xs font-medium text-rose-400"
                  >
                    {fieldErrors.minStake.hint}
                  </p>
                )}
              </div>
            </div>

            {connectionError && (
              <div
                role="alert"
                className="rounded-lg ah-alert-error border px-3.5 py-2.5 text-xs"
              >
                {connectionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-lg ah-btn-secondary px-4 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="create-table-submit"
                className="h-11 rounded-lg ah-btn-primary px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Opening...' : 'Create Table'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
