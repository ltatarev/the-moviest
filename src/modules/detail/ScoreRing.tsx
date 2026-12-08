import cn from 'classnames';
import type { CSSProperties } from 'react';

const SIZES = {
  md: { box: 64, radius: 27, stroke: 5, text: 'text-[19px]' },
  sm: { box: 44, radius: 18, stroke: 4, text: 'text-[14px]' },
} as const;

type ScoreRingProps = {
  score: number;
  /** `sm` sits inline next to text, for example in a masthead meta row. */
  size?: keyof typeof SIZES;
};

/** TMDB's average vote drawn as a dial, 0–100. */
export function ScoreRing({ score, size = 'md' }: ScoreRingProps) {
  const { box, radius, stroke, text } = SIZES[size];
  const circumference = 2 * Math.PI * radius;
  const centre = box / 2;

  return (
    <div className="relative flex-none" style={{ width: box, height: box }}>
      <svg width={box} height={box} aria-hidden className="-rotate-90">
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.12)"
          strokeWidth={stroke}
        />
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke="#FF4D6D"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          style={{ '--score-empty': circumference } as CSSProperties}
          className="score-arc"
        />
      </svg>
      <span
        className={cn(
          'absolute inset-0 grid place-items-center font-display font-bold tabular-nums',
          text,
        )}
      >
        {score}
      </span>
    </div>
  );
}
