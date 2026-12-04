import React from 'react';
import { History } from 'lucide-react';
import { ERA_OPTIONS, useEra } from '../context/EraContext';

export function TimeMachineSwitch() {
  const { era, setEra } = useEra();

  return (
    <div
      role="group"
      aria-label="Time Machine"
      data-testid="time-machine-switch"
      className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1 ah-inset"
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold ah-text-muted pr-0.5 whitespace-nowrap">
        <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Time Machine</span>
        <span className="sm:hidden">Era</span>
      </span>

      <div className="inline-flex items-center gap-1">
        {ERA_OPTIONS.map((option) => {
          const active = era === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              title={option.subtitle}
              data-testid={`era-option-${option.id}`}
              onClick={() => setEra(option.id)}
              className={`h-7 min-w-[40px] px-2 text-[11px] font-mono-num font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer whitespace-nowrap ${
                active
                  ? 'ah-btn-primary'
                  : 'ah-btn-secondary opacity-85 hover:opacity-100'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
