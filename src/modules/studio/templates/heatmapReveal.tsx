import type { HeatmapData } from '@lib/studio/types';
import { fetchHeatmap } from '../api';
import {
  AccentText,
  Backdrop,
  CardFrame,
  Grain,
  Wordmark,
} from '../components/Card';
import { Poster } from '../components/Poster';
import {
  bandFor,
  bestAndWorst,
  cellColours,
  cellLayout,
  showAverage,
  splitHeatmap,
  type HeatmapPart,
  type Pick as EpisodePick,
} from '../heatmap';
import {
  easeOutCubic,
  progress,
  quantize,
  rollValue,
  type SlideMotion,
} from '../motion';
import { getSkin, styleField, type CardStyleId, type Skin } from '../styles';
import { slugify } from '../text';
import {
  colors,
  fonts,
  HEATMAP_NO_VOTES,
  HEATMAP_PALETTES,
  type HeatmapPalette,
} from '../theme';
import type { PickedTitle, TemplateDef } from '../types';

type Input = {
  style: CardStyleId;
  show: PickedTitle | null;
  headline: string;
  minVotes: number;
  palette: HeatmapPalette;
  average: 'show' | 'hide';
};

type Data = HeatmapData;

/** The styles the heatmap offers: the loud washes would fight the cells. */
const HEATMAP_STYLES: CardStyleId[] = ['classic', 'aurora', 'glass', 'plus'];

const LABEL_COLUMN = 56;
const GAP = 10;
const SUMMARY_ROW_HEIGHT = 40;
const SUMMARY_ROW_GAP = 8;
/** Width of the verdict tile (the average) at the right end of the header. */
const VERDICT_WIDTH = 212;
/**
 * Icon glass puts the grid on a dark glass panel, so the purple cells do not
 * melt into the purple wash. `solid` is the panel over the wash, for rings.
 */
const GLASS_GRID_PANEL = {
  fill: 'rgba(14, 10, 22, 0.55)',
  border: 'rgba(255, 255, 255, 0.14)',
  solid: '#1E1538',
  /** Padding and border height the panel adds; the grid gives it up. */
  spaceY: 2 * 18 + 2 * 2,
};
/** The grid area below the header. The verdict tile sits beside the rows. */
const GRID_AREA = { width: 952 - LABEL_COLUMN - GAP, height: 856 };

/**
 * The reveal animation, after a "guess the score" reel: the cells fill in,
 * the scores stay hidden, then they roll like a slot machine and land one
 * after the other: the worst, the best, then the average (when shown) as the
 * verdict. A best or worst landing stamps a ring on its cell.
 */
const MOTION = {
  fps: 30,
  /** The shortest clip. A longer reveal makes the clip longer. */
  minDurationMs: 6000,
  /** The still hold after the last landing. */
  endHoldMs: 1500,
  /** The cells fill in over this time, in a diagonal wave. */
  cascadeMs: 1200,
  cellMs: 300,
  /** How long the rolling number shows each value. */
  rollStepMs: 66,
  /** The first roll starts here. */
  firstRollAt: 1700,
  rollMs: 800,
  /** From one landing to the next roll. */
  pauseMs: 200,
  /** The longer pause before the verdict rolls, for suspense. */
  verdictPauseMs: 500,
  verdictRollMs: 1000,
  popMs: 300,
  /** The stamp scale at the start of a pop; it shrinks to 1. */
  stampCell: 1.45,
  stampChip: 1.25,
  /** The tile is bigger, so a smaller scale gives the same stamp. */
  stampVerdict: 1.16,
} as const;

type ChipState = {
  /** The number on the chip. Null shows "?.?". */
  value: number | null;
  revealed: boolean;
  /** 0 at the landing, 1 when the pop is over. */
  pop: number;
};

type HeatmapMotionState = {
  /** Time on the cascade clock, in ms. Stops at `MOTION.cascadeMs`. */
  cascade: number;
  /** Null when the card shows no average. */
  average: ChipState | null;
  worst: ChipState;
  best: ChipState;
};

/** The roll window of the chip at `slot` in the reveal order. */
type RollWindow = { rollFrom: number; landAt: number };

/** The roll windows in reveal order: worst, best, then the verdict. */
function revealWindows(): {
  worst: RollWindow;
  best: RollWindow;
  verdict: RollWindow;
} {
  const worst = rollWindow(0);
  const best = rollWindow(1);
  const verdictFrom = best.landAt + MOTION.verdictPauseMs;

  return {
    worst,
    best,
    verdict: {
      rollFrom: verdictFrom,
      landAt: verdictFrom + MOTION.verdictRollMs,
    },
  };
}

function rollWindow(slot: number): RollWindow {
  const rollFrom = MOTION.firstRollAt + slot * (MOTION.rollMs + MOTION.pauseMs);

  return { rollFrom, landAt: rollFrom + MOTION.rollMs };
}

function chipAt(
  t: number,
  timing: { rollFrom: number; landAt: number },
  final: number,
  seed: number,
  range: { min: number; max: number },
  decimals: 1 | 2 = 1,
): ChipState {
  if (t < timing.rollFrom) {
    return { value: null, revealed: false, pop: 0 };
  }

  if (t < timing.landAt) {
    const step = Math.floor((t - timing.rollFrom) / MOTION.rollStepMs);
    const rolled = rollValue(seed, step, range.min * 10, range.max * 10) / 10;

    return {
      value: decimals === 2 ? rolled : Math.round(rolled * 10) / 10,
      revealed: false,
      pop: 0,
    };
  }

  return {
    value: final,
    revealed: true,
    pop: quantize(progress(t, timing.landAt, MOTION.popMs)),
  };
}

/** Scale of a stamp at pop progress `pop`: `from` at 0, 1 at the end. */
function stampScale(pop: number, from: number): number {
  return 1 + (from - 1) * (1 - easeOutCubic(pop));
}

function yearsLabel(show: HeatmapData['show']): string | null {
  if (!show.firstYear) {
    return null;
  }

  const end = show.inProduction ? 'now' : show.lastYear;

  return end && end !== show.firstYear
    ? `${show.firstYear}–${end}`
    : show.firstYear;
}

/**
 * One summary row: the score chip, then the label, a detail, and a name.
 * The chip has the cell colour of its score, so a row links to its cell.
 */
function SummaryRow({
  label,
  value,
  decimals,
  palette,
  skin,
  detail,
  hiddenDetail,
  name,
  ring,
  chip,
}: {
  label: string;
  value: number;
  decimals: 1 | 2;
  palette: HeatmapPalette;
  skin: Skin;
  detail: string;
  /** The detail while the score is hidden in the animation. */
  hiddenDetail: string;
  name?: string;
  /** The same ring as the cell in the grid, so the two read as one. */
  ring: boolean;
  /** The animation state; without it the row shows its final look. */
  chip?: ChipState;
}) {
  const revealed = chip ? chip.revealed : true;
  const shown = chip ? chip.value : value;
  const cell = revealed
    ? cellColours(value, palette)
    : { fill: HEATMAP_NO_VOTES.fill, text: skin.text };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        minWidth: 0,
        height: SUMMARY_ROW_HEIGHT,
      }}
    >
      <span
        style={{
          flexShrink: 0,
          width: 84,
          height: SUMMARY_ROW_HEIGHT,
          borderRadius: 10,
          background: cell.fill,
          color: cell.text,
          // A hidden chip has the dark empty fill: the ring keeps it visible.
          boxShadow:
            ring || !revealed
              ? `0 0 0 3px ${skin.ground}, 0 0 0 6px ${skin.text}`
              : undefined,
          transform:
            chip && revealed && chip.pop < 1
              ? `scale(${stampScale(chip.pop, MOTION.stampChip)})`
              : undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: fonts.display,
          fontWeight: 700,
          fontSize: 26,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {shown === null
          ? decimals === 2
            ? '?.??'
            : '?.?'
          : shown.toFixed(decimals)}
      </span>
      <span
        style={{
          flexShrink: 0,
          width: 84,
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: skin.textTertiary,
        }}
      >
        {label}
      </span>
      <span
        style={{
          flexShrink: 0,
          minWidth: 112,
          fontFamily: fonts.display,
          fontWeight: 600,
          fontSize: 28,
          color: skin.text,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {revealed ? detail : hiddenDetail}
      </span>
      {revealed && name && (
        <span
          style={{
            minWidth: 0,
            fontSize: 26,
            color: skin.textSecondary,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          “{name}”
        </span>
      )}
    </div>
  );
}

function EpisodeRow({
  label,
  pick,
  palette,
  skin,
  chip,
}: {
  label: string;
  pick: EpisodePick;
  palette: HeatmapPalette;
  skin: Skin;
  chip?: ChipState;
}) {
  return (
    <SummaryRow
      label={label}
      value={pick.vote}
      decimals={1}
      palette={palette}
      skin={skin}
      detail={`S${pick.season} E${pick.episode}`}
      hiddenDetail="S? E?"
      name={pick.name}
      ring
      chip={chip}
    />
  );
}

/**
 * The verdict: the show average as a tile filled with its band colour, with
 * the band name. It is the one solid block in the header, so it reads as the
 * answer and not as a third row. It has no ring: no single cell matches it.
 */
function VerdictTile({
  average,
  palette,
  skin,
  chip,
}: {
  average: { value: number; count: number };
  palette: HeatmapPalette;
  skin: Skin;
  /** The animation state; without it the tile shows its final look. */
  chip?: ChipState;
}) {
  const revealed = chip ? chip.revealed : true;
  const shown = chip ? chip.value : average.value;
  const colours = cellColours(average.value, palette);
  const ink = revealed ? colours.text : skin.text;

  return (
    <div
      style={{
        flexShrink: 0,
        alignSelf: 'stretch',
        width: VERDICT_WIDTH,
        boxSizing: 'border-box',
        padding: '18px 20px 16px',
        borderRadius: 24,
        background: revealed ? colours.fill : 'rgba(255, 255, 255, 0.06)',
        border: revealed ? 'none' : '2px solid rgba(255, 255, 255, 0.18)',
        color: ink,
        transform:
          chip && revealed && chip.pop < 1
            ? `scale(${stampScale(chip.pop, MOTION.stampVerdict)})`
            : undefined,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <span
        style={{
          fontSize: 20,
          fontWeight: 600,
          opacity: 0.78,
        }}
      >
        Show average
      </span>
      <span
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 4,
          fontFamily: fonts.display,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span
          style={{
            fontSize: 68,
            fontWeight: 800,
            lineHeight: 0.9,
            letterSpacing: '-0.03em',
          }}
        >
          {shown === null ? '?.??' : shown.toFixed(2)}
        </span>
        <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.78 }}>
          /10
        </span>
      </span>
      <span
        style={{
          fontFamily: fonts.display,
          fontSize: 30,
          fontWeight: 700,
          lineHeight: 1,
          // Hidden keeps its height, so the tile does not jump at the landing.
          visibility: revealed ? 'visible' : 'hidden',
        }}
      >
        {bandFor(average.value, palette).label}
      </span>
    </div>
  );
}

function HeatmapCard({
  input,
  data,
  part,
  partIndex,
  partCount,
  motion,
}: {
  input: Input;
  data: Data;
  part: HeatmapPart;
  partIndex: number;
  partCount: number;
  /** The animation state; without it the card shows its final look. */
  motion?: HeatmapMotionState;
}) {
  const extremes = bestAndWorst(data.seasons, input.minVotes);
  const average =
    extremes && input.average === 'show'
      ? showAverage(data.seasons, input.minVotes)
      : null;
  const rows = part.episodeTo - part.episodeFrom + 1;
  const gridPanel = input.style === 'glass' ? GLASS_GRID_PANEL : null;
  const area = {
    ...GRID_AREA,
    height: GRID_AREA.height - (gridPanel ? GLASS_GRID_PANEL.spaceY : 0),
  };
  const layout = cellLayout(part.seasons.length, rows, area, GAP);
  const years = yearsLabel(data.show);
  const seasonRange =
    partCount > 1
      ? `part ${partIndex + 1}/${partCount} · S${part.seasons[0].number}–S${part.seasons[part.seasons.length - 1].number}` +
        (part.episodeFrom > 1 ||
        part.episodeTo < Math.max(...part.seasons.map((s) => s.episodes.length))
          ? ` · E${part.episodeFrom}–E${part.episodeTo}`
          : '')
      : null;
  const eyebrow = [data.show.title, years, seasonRange]
    .filter(Boolean)
    .join(' · ');
  const gridColumns = `${LABEL_COLUMN}px repeat(${part.seasons.length}, ${layout.cellWidth}px)`;
  const episodeNumbers = Array.from(
    { length: rows },
    (_, index) => part.episodeFrom + index,
  );
  const skin = getSkin(input.style);
  const isClassic = skin.id === 'classic';
  // The highlight ring needs a solid gap colour; on a panel it is the panel's.
  const ringGap = gridPanel ? gridPanel.solid : skin.ground;
  // The cascade runs along diagonals: season index plus episode row.
  const lastDiagonal = Math.max(1, part.seasons.length - 1 + rows - 1);

  return (
    <CardFrame
      background={skin.ground}
      color={skin.text}
      style={{
        padding: '60px 64px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      {isClassic ? (
        <Grain opacity={0.12} blend="overlay" />
      ) : (
        <Backdrop skin={skin} />
      )}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          gap: 28,
          alignItems: 'center',
        }}
      >
        <Poster
          path={data.show.posterPath}
          seed={data.show.id}
          size="w185"
          width={104}
          height={156}
          radius={16}
        />
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            minWidth: 0,
          }}
        >
          <span
            style={{
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: isClassic ? colors.textTertiary : skin.textSecondary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {eyebrow}
          </span>
          <div
            style={{
              fontFamily: fonts.display,
              fontWeight: 800,
              fontSize: 60,
              lineHeight: 1,
              letterSpacing: '-0.02em',
            }}
          >
            <AccentText text={input.headline} accentColor={skin.accent} />
          </div>
          {extremes && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: SUMMARY_ROW_GAP,
                marginTop: 10,
              }}
            >
              <EpisodeRow
                label="Best"
                pick={extremes.best}
                palette={input.palette}
                skin={skin}
                chip={motion?.best}
              />
              <EpisodeRow
                label="Worst"
                pick={extremes.worst}
                palette={input.palette}
                skin={skin}
                chip={motion?.worst}
              />
            </div>
          )}
        </div>
        {average && (
          <VerdictTile
            average={average}
            palette={input.palette}
            skin={skin}
            chip={motion?.average ?? undefined}
          />
        )}
      </div>

      <div
        style={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: GAP,
          ...(gridPanel
            ? {
                margin: '0 -24px',
                padding: '18px 24px',
                borderRadius: 28,
                background: gridPanel.fill,
                border: `2px solid ${gridPanel.border}`,
              }
            : null),
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: gridColumns,
            gap: GAP,
          }}
        >
          <span />
          {part.seasons.map((season) => (
            <span
              key={season.number}
              style={{
                textAlign: 'center',
                fontFamily: fonts.display,
                fontWeight: 600,
                fontSize: 26,
                color: skin.textSecondary,
              }}
            >
              S{season.number}
            </span>
          ))}
        </div>
        {episodeNumbers.map((episodeNumber) => (
          <div
            key={episodeNumber}
            style={{
              display: 'grid',
              gridTemplateColumns: gridColumns,
              gap: GAP,
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: Math.min(24, layout.cellHeight * 0.5),
                color: skin.textTertiary,
              }}
            >
              E{episodeNumber}
            </span>
            {part.seasons.map((season, seasonIndex) => {
              const episode = season.episodes.find(
                (item) => item.number === episodeNumber,
              );

              if (!episode) {
                return (
                  <div
                    key={season.number}
                    style={{ height: layout.cellHeight }}
                  />
                );
              }

              const enough = episode.votes >= input.minVotes;
              const band = cellColours(episode.vote, input.palette);
              const extremeKey =
                extremes === null
                  ? null
                  : (['best', 'worst'] as const).find(
                      (key) =>
                        extremes[key].season === season.number &&
                        extremes[key].episode === episodeNumber,
                    );
              const chip = extremeKey && motion ? motion[extremeKey] : null;
              // In the animation, a ring shows only after its score lands.
              const isExtreme = Boolean(extremeKey) && (!chip || chip.revealed);
              const diagonal = seasonIndex + episodeNumber - part.episodeFrom;
              const shown = motion
                ? easeOutCubic(
                    progress(
                      motion.cascade,
                      (diagonal / lastDiagonal) *
                        (MOTION.cascadeMs - MOTION.cellMs),
                      MOTION.cellMs,
                    ),
                  )
                : 1;
              const scale =
                chip && chip.revealed && chip.pop < 1
                  ? stampScale(chip.pop, MOTION.stampCell)
                  : 0.6 + 0.4 * shown;

              return (
                <div
                  key={season.number}
                  style={{
                    height: layout.cellHeight,
                    borderRadius: Math.min(14, layout.cellHeight / 4),
                    boxSizing: 'border-box',
                    background: enough ? band.fill : HEATMAP_NO_VOTES.fill,
                    border: enough
                      ? 'none'
                      : `2px solid ${HEATMAP_NO_VOTES.border}`,
                    color: enough ? band.text : HEATMAP_NO_VOTES.text,
                    // A ring in the ground colour, then one in the text
                    // colour: it finds the best and worst cells in the grid.
                    boxShadow: isExtreme
                      ? `0 0 0 3px ${ringGap}, 0 0 0 6px ${skin.text}`
                      : undefined,
                    position: 'relative',
                    zIndex: isExtreme ? 1 : undefined,
                    opacity: shown < 1 ? shown : undefined,
                    transform: scale !== 1 ? `scale(${scale})` : undefined,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: fonts.display,
                    fontWeight: 700,
                    fontSize: layout.fontSize,
                  }}
                >
                  {layout.showNumbers
                    ? enough
                      ? episode.vote.toFixed(1)
                      : '–'
                    : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <span style={{ fontSize: 22, color: skin.textTertiary }}>
          Data: TMDB
        </span>
        <Wordmark size={44} color={skin.text} />
      </div>
    </CardFrame>
  );
}

function heatmapMotion(
  input: Input,
  data: Data,
  part: HeatmapPart,
  partIndex: number,
  partCount: number,
): SlideMotion<HeatmapMotionState> {
  const extremes = bestAndWorst(data.seasons, input.minVotes);
  // The rolling numbers stay inside the show's own range of scores.
  const range = extremes
    ? { min: extremes.worst.vote, max: extremes.best.vote }
    : { min: 0, max: 10 };
  const seed = data.show.id * 31 + partIndex;
  const average =
    extremes && input.average === 'show'
      ? showAverage(data.seasons, input.minVotes)
      : null;
  const windows = revealWindows();
  const lastLanding = average ? windows.verdict.landAt : windows.best.landAt;

  return {
    fps: MOTION.fps,
    durationMs: Math.max(MOTION.minDurationMs, lastLanding + MOTION.endHoldMs),
    stateAt: (t) => ({
      cascade: Math.min(t, MOTION.cascadeMs),
      average: average
        ? chipAt(t, windows.verdict, average.value, seed + 2, range, 2)
        : null,
      worst: chipAt(t, windows.worst, extremes?.worst.vote ?? 0, seed, range),
      best: chipAt(t, windows.best, extremes?.best.vote ?? 0, seed + 1, range),
    }),
    render: (state) => (
      <HeatmapCard
        input={input}
        data={data}
        part={part}
        partIndex={partIndex}
        partCount={partCount}
        motion={state}
      />
    ),
  };
}

/**
 * The episode heatmap as a "guess the score" post: no legend, a verdict tile
 * with the show average, and a reveal animation that exports as MP4.
 * `heatmap.tsx` keeps the still card with its legend.
 */
export const heatmapReveal: TemplateDef<Input, Data> = {
  id: 'heatmap-reveal',
  name: 'Episode heatmap reveal',
  description:
    'The episode grid with a show average. The scores roll and land one by one, for an MP4 reel.',
  fields: {
    style: styleField(HEATMAP_STYLES),
    show: { kind: 'title', label: 'Show', media: 'tv' },
    headline: {
      kind: 'text',
      label: 'Headline',
      help: 'Wrap one word in *asterisks* for the coral accent.',
      max: 40,
    },
    minVotes: {
      kind: 'number',
      label: 'Minimum votes per episode',
      help: 'Episodes with fewer votes show as a dash. They do not count for the best, worst and average.',
      min: 0,
      max: 500,
    },
    palette: {
      kind: 'select',
      label: 'Colours',
      help: 'Traffic light and colour-blind safe use the scales readers already know.',
      options: (Object.keys(HEATMAP_PALETTES) as HeatmapPalette[]).map(
        (value) => ({ value, label: HEATMAP_PALETTES[value].label }),
      ),
    },
    average: {
      kind: 'select',
      label: 'Show average',
      help: 'The mean score of all episodes with enough votes, as a tile beside the best and worst. In the video it lands last.',
      options: [
        { value: 'show', label: 'Show average' },
        { value: 'hide', label: 'Hide average' },
      ],
    },
  },
  defaults: {
    style: 'classic',
    show: null,
    headline: 'When did it *fall off?*',
    minVotes: 5,
    palette: 'brand',
    average: 'show',
  },
  validate: () => [],
  dataKey: (input) => String(input.show?.id ?? ''),
  resolve: async (input) => {
    if (!input.show) {
      throw new Error('Pick a show');
    }

    return fetchHeatmap(input.show.id);
  },
  slides: (input, data) => {
    if (!data.seasons.length) {
      return [];
    }

    const parts = splitHeatmap(data.seasons);

    return parts.map((part, index) => ({
      key: `part-${index}`,
      label: parts.length > 1 ? `Part ${index + 1}` : 'Heatmap',
      element: (
        <HeatmapCard
          input={input}
          data={data}
          part={part}
          partIndex={index}
          partCount={parts.length}
        />
      ),
      motion: heatmapMotion(input, data, part, index, parts.length),
    }));
  },
  slug: (_input, data) => slugify(data.show.title),
};
