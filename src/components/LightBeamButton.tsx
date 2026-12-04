import React from 'react';

export interface LightBeamButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  gradientColors?: [string, string, string];
}

const DEFAULT_GRADIENT_COLORS: [string, string, string] = [
  '#2563EB', // cobalt blue
  '#67E8F9', // icy cyan
  '#F59E0B', // Pip's gold
];

export function LightBeamButton({
  children,
  className = '',
  gradientColors = DEFAULT_GRADIENT_COLORS,
  style,
  type = 'button',
  ...rest
}: LightBeamButtonProps) {
  const [c1, c2, c3] = gradientColors;
  const beamVars = {
    '--ah-beam-c1': c1,
    '--ah-beam-c2': c2,
    '--ah-beam-c3': c3,
    ...style,
  } as React.CSSProperties;

  return (
    <button
      type={type}
      style={beamVars}
      className={`ah-beam-btn shrink-0 cursor-pointer whitespace-nowrap text-xs sm:text-sm font-bold ${className}`}
      {...rest}
    >
      <span aria-hidden="true" className="ah-beam-ring" />
      <span aria-hidden="true" className="ah-beam-core">
        <span className="inline-flex items-center justify-center gap-2 pointer-events-none">
          {children}
        </span>
      </span>
    </button>
  );
}
