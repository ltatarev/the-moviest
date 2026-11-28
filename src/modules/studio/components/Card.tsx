import type { CSSProperties, ReactNode } from 'react';
import { CARD_HEIGHT, CARD_WIDTH, colors, fonts } from '../theme';
import { parseAccent } from '../text';
import type { Skin } from '../styles';
import { Poster } from './Poster';

/**
 * Root of every exported card: a fixed 1080×1350 box with its own reset, so
 * the site's Tailwind/Mantine base styles never reach the export.
 */
export function CardFrame({
  background,
  color,
  children,
  style,
}: {
  background: string;
  color: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      data-studio-card
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        background,
        color,
        fontFamily: fonts.body,
        fontSize: 28,
        fontWeight: 400,
        fontStyle: 'normal',
        lineHeight: 1.3,
        letterSpacing: 'normal',
        textAlign: 'left',
        WebkitFontSmoothing: 'antialiased',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Film grain. A committed PNG, not an SVG filter: it exports reliably. */
export function Grain({
  opacity,
  blend,
}: {
  opacity: number;
  blend: 'overlay' | 'multiply' | 'soft-light';
}) {
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'url(/studio/grain.png)',
        backgroundRepeat: 'repeat',
        backgroundSize: '512px 512px',
        opacity,
        mixBlendMode: blend,
        pointerEvents: 'none',
      }}
    />
  );
}

export function Wordmark({
  size,
  color,
  weight = 800,
  withIcon = false,
}: {
  size: number;
  color: string;
  weight?: 700 | 800;
  withIcon?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: size * 0.4,
        color,
      }}
    >
      {withIcon && (
        <svg
          width={size * 1.1}
          height={size * 1.1}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth={2}
          aria-hidden
        >
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M3 9h18M8 5v4M16 5v4" />
        </svg>
      )}
      <span
        style={{
          fontFamily: fonts.display,
          fontWeight: weight,
          fontSize: size,
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        moviest
      </span>
    </div>
  );
}

/** Headline copy where `*word*` renders italic in the accent colour. */
export function AccentText({
  text,
  accentColor = colors.coral,
}: {
  text: string;
  accentColor?: string;
}) {
  return (
    <>
      {parseAccent(text).map((segment, index) =>
        segment.accent ? (
          <span key={index} style={{ color: accentColor, fontStyle: 'italic' }}>
            {segment.text}
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export function Arrow({ color, size = 68 }: { color: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size * 0.6}
      viewBox="0 0 34 20"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M2 10h28M22 2l8 8-8 8" />
    </svg>
  );
}

export function ProviderPills({
  names,
  skin,
}: {
  names: string[];
  /** Without a skin the pills keep the classic colours. */
  skin?: Skin;
}) {
  if (!names.length) {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: 16,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      <span
        style={{
          fontSize: 24,
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: skin?.textTertiary ?? colors.textTertiary,
        }}
      >
        Stream on
      </span>
      {names.map((name) => (
        <span
          key={name}
          style={{
            fontSize: 26,
            fontWeight: 600,
            padding: '12px 24px',
            borderRadius: 999,
            background: skin?.pill.fill ?? colors.pillFill,
            color: skin?.pill.text ?? colors.pillText,
            ...(skin && skin.id !== 'classic'
              ? { border: `2px solid ${skin.pill.border}` }
              : null),
            lineHeight: 1.2,
          }}
        >
          {name}
        </span>
      ))}
    </div>
  );
}

type MosaicPoster = { posterPath: string | null; id: number };

/**
 * The style's background: its gradient wash, or for "wall" a tilted poster
 * mosaic under a purple wash. Then the grain. Draw it as the first child of
 * a `CardFrame` whose background is `skin.ground`.
 */
export function Backdrop({
  skin,
  posters = [],
}: {
  skin: Skin;
  posters?: MosaicPoster[];
}) {
  const tiles = posters.length
    ? Array.from({ length: 20 }, (_, index) => posters[index % posters.length])
    : [];

  return (
    <>
      {skin.wash && (
        <div
          aria-hidden
          style={{ position: 'absolute', inset: 0, background: skin.wash }}
        />
      )}
      {skin.id === 'wall' && (
        <>
          <div
            aria-hidden
            style={{
              position: 'absolute',
              left: -160,
              top: -140,
              width: 1400,
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: 22,
              transform: 'rotate(-8deg)',
              filter: 'blur(3px) saturate(1.15)',
            }}
          >
            {tiles.map((title, index) => (
              <Poster
                key={index}
                path={title.posterPath}
                seed={title.id}
                size="w342"
                width="100%"
                height="auto"
                radius={18}
                style={{ aspectRatio: '2 / 3' }}
              />
            ))}
          </div>
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              background: [
                'radial-gradient(70% 45% at 0% 0%, rgba(124, 92, 255, 0.55) 0%, rgba(124, 92, 255, 0) 100%)',
                'radial-gradient(60% 40% at 100% 0%, rgba(193, 59, 176, 0.45) 0%, rgba(193, 59, 176, 0) 100%)',
                'linear-gradient(180deg, rgba(42, 27, 69, 0.55) 0%, rgba(20, 13, 34, 0.78) 45%, rgba(14, 10, 22, 0.94) 75%, #0E0A16 100%)',
              ].join(', '),
            }}
          />
        </>
      )}
      <Grain opacity={skin.grain.opacity} blend={skin.grain.blend} />
    </>
  );
}
