import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePip } from '../context/PipContext';

interface RunawayJoinButtonProps {
  label: string;
  onActivate: () => void;
}

const SURRENDER_KEY = 'ah_runaway_surrendered';

export function RunawayJoinButton({ label, onActivate }: RunawayJoinButtonProps) {
  const { triggerChaseStep } = usePip();
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const [surrendered, setSurrendered] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SURRENDER_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [dodgeCount, setDodgeCount] = useState<number>(() => (surrendered ? 3 : 0));
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 8, y: 18 });

  const inProximityRef = useRef(false);
  const dodgeRef = useRef(dodgeCount);
  const surrenderedRef = useRef(surrendered);
  const lastTouchRef = useRef(0);

  useEffect(() => {
    dodgeRef.current = dodgeCount;
  }, [dodgeCount]);

  useEffect(() => {
    surrenderedRef.current = surrendered;
  }, [surrendered]);

  const computeNextOffset = useCallback(
    (pointerX: number, pointerY: number) => {
      const arena = arenaRef.current;
      const btn = buttonRef.current;
      if (!arena || !btn) return { x: 8, y: 18 };

      const arenaRect = arena.getBoundingClientRect();
      const btnW = btn.offsetWidth;
      const btnH = btn.offsetHeight;

      const maxLeft = Math.max(8, arenaRect.width - btnW - 10);
      const maxTop = Math.max(4, arenaRect.height - btnH - 10);

      const candidates = [
        { x: 6, y: 4 },
        { x: maxLeft, y: 4 },
        { x: 6, y: maxTop },
        { x: maxLeft, y: maxTop },
        { x: Math.round(maxLeft * 0.5), y: maxTop },
      ];

      // Pick the candidate farthest from the pointer that isn't the current position
      let best = candidates[0];
      let bestDist = -1;

      for (const c of candidates) {
        const movedEnough = Math.hypot(c.x - offset.x, c.y - offset.y) > 24;
        if (!movedEnough && candidates.length > 1) continue;
        const centerX = arenaRect.left + c.x + btnW / 2;
        const centerY = arenaRect.top + c.y + btnH / 2;
        const dist = Math.hypot(centerX - pointerX, centerY - pointerY);
        if (dist > bestDist) {
          bestDist = dist;
          best = c;
        }
      }
      return best;
    },
    [offset.x, offset.y]
  );

  const handleApproachCheck = useCallback(
    (clientX: number, clientY: number, pointerType: string) => {
      if (surrenderedRef.current) return;
      if (pointerType === 'touch') return;

      const btn = buttonRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();

      const triggerMargin = 22;
      const leaveMargin = 52;

      const insideTrigger =
        clientX >= rect.left - triggerMargin &&
        clientX <= rect.right + triggerMargin &&
        clientY >= rect.top - triggerMargin &&
        clientY <= rect.bottom + triggerMargin;

      const outsideLeave =
        clientX < rect.left - leaveMargin ||
        clientX > rect.right + leaveMargin ||
        clientY < rect.top - leaveMargin ||
        clientY > rect.bottom + leaveMargin;

      if (outsideLeave) {
        inProximityRef.current = false;
        return;
      }

      if (insideTrigger && !inProximityRef.current) {
        inProximityRef.current = true;
        const current = dodgeRef.current;

        if (current < 3) {
          const next = (current + 1) as 1 | 2 | 3;
          dodgeRef.current = next;
          setDodgeCount(next);
          setOffset(computeNextOffset(clientX, clientY));
          triggerChaseStep(next);
        } else {
          // 4th approach: stay still and surrender
          surrenderedRef.current = true;
          setSurrendered(true);
          try {
            window.sessionStorage.setItem(SURRENDER_KEY, '1');
          } catch {
            // ignore storage errors
          }
          triggerChaseStep(4);
        }
      }
    },
    [computeNextOffset, triggerChaseStep]
  );

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    handleApproachCheck(e.clientX, e.clientY, e.pointerType);
  };

  const handleArenaPointerLeave = () => {
    inProximityRef.current = false;
  };

  const handleButtonPointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    handleApproachCheck(e.clientX, e.clientY, e.pointerType);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // e.detail === 0 indicates keyboard activation (Enter / Space) — always allowed immediately
    const isKeyboard = e.detail === 0;
    const isRecentTouch = Date.now() - lastTouchRef.current < 1200;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (isKeyboard || isRecentTouch || isCoarsePointer || surrenderedRef.current) {
      onActivate();
      return;
    }

    // Safety fallback if a fine pointer somehow clicked before pointermove registered
    handleApproachCheck(e.clientX, e.clientY, 'mouse');
  };

  return (
    <div
      ref={arenaRef}
      onPointerMove={handleArenaPointerMove}
      onPointerLeave={handleArenaPointerLeave}
      data-testid="runaway-arena"
      className="relative h-[88px] w-full sm:w-[320px] rounded-xl border border-dashed ah-inset p-1 overflow-hidden shrink-0"
    >
      <button
        ref={buttonRef}
        type="button"
        onTouchStart={() => {
          lastTouchRef.current = Date.now();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') {
            lastTouchRef.current = Date.now();
          }
        }}
        onPointerEnter={handleButtonPointerEnter}
        onClick={handleClick}
        style={{
          transform: surrendered
            ? 'translate3d(8px, 18px, 0)'
            : `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
        className="inline-flex h-11 min-w-[148px] items-center justify-center rounded-lg ah-btn-primary px-5 text-sm font-semibold shadow-md transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 cursor-pointer whitespace-nowrap"
      >
        {label}
      </button>
    </div>
  );
}
