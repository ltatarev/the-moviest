import { useEffect, useState, type ReactElement } from 'react';
import type { SlideMotion } from '../motion';
import { CARD_HEIGHT, CARD_WIDTH } from '../theme';

const chipButtonClass =
  'rounded-full border border-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/10 disabled:opacity-40';

/**
 * Plays a motion once in real time. Returns the time in ms. The value is
 * only current while `playing` is true.
 */
function usePlayback(
  motion: SlideMotion | undefined,
  playing: boolean,
  onEnd: () => void,
): number | null {
  const [t, setT] = useState<number | null>(null);

  useEffect(() => {
    if (!motion || !playing) {
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;

      if (elapsed >= motion.durationMs) {
        onEnd();

        return;
      }

      setT(elapsed);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [motion, playing, onEnd]);

  return t;
}

/**
 * Shows a card scaled down. The card node itself stays unscaled (the
 * transform sits on a wrapper), so exporting it gives a true 1080×1350 PNG.
 * A slide with a motion also gets a play button and an MP4 export.
 */
export function SlidePreview({
  element,
  motion,
  label,
  scale,
  onExport,
  onExportVideo,
  exporting,
  videoProgress,
  disabled,
  cardRef,
}: {
  element: ReactElement;
  motion?: SlideMotion;
  label: string;
  scale: number;
  onExport: () => void;
  onExportVideo?: () => void;
  exporting: boolean;
  /** 0–1 while the MP4 of this slide renders, else null. */
  videoProgress: number | null;
  disabled: boolean;
  cardRef: (node: HTMLDivElement | null) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [stop] = useState(() => () => setPlaying(false));
  const t = usePlayback(motion, playing, stop);
  const shown =
    motion && playing && t !== null
      ? motion.render(motion.stateAt(t))
      : element;

  return (
    <figure className="m-0 flex shrink-0 flex-col gap-2">
      <div
        className="overflow-hidden rounded-lg ring-1 ring-white/10"
        style={{ width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }}
      >
        <div
          style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          <div ref={cardRef} style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}>
            {shown}
          </div>
        </div>
      </div>
      <figcaption className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-dim">{label}</span>
        <span className="flex gap-1.5">
          {motion && (
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              className={chipButtonClass}
              aria-pressed={playing}
            >
              {playing ? 'Stop' : 'Play'}
            </button>
          )}
          {motion && onExportVideo && (
            <button
              type="button"
              onClick={onExportVideo}
              disabled={disabled || videoProgress !== null}
              className={chipButtonClass}
            >
              {videoProgress !== null
                ? `${Math.round(videoProgress * 100)}%`
                : 'MP4'}
            </button>
          )}
          <button
            type="button"
            onClick={onExport}
            disabled={disabled || exporting || playing}
            className={chipButtonClass}
          >
            {exporting ? '…' : 'PNG'}
          </button>
        </span>
      </figcaption>
    </figure>
  );
}
