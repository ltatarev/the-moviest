import type { Region, TrendingItem, TrendingSource } from '@lib/studio/types';
import { REGIONS } from '@lib/studio/types';
import { fetchTrending } from '../api';
import { Backdrop, CardFrame, Grain, Wordmark } from '../components/Card';
import { Poster } from '../components/Poster';
import {
  currentMonth,
  fillPlaceholders,
  fitFontSize,
  hasPlaceholder,
  monthLabel,
  slugify,
} from '../text';
import { getSkin, styleField, type CardStyleId, type Skin } from '../styles';
import { colors, fonts } from '../theme';
import type { PickedTitle, TemplateDef } from '../types';

type Input = {
  style: CardStyleId;
  source: TrendingSource;
  month: string;
  region: Region;
  eyebrow: string;
  heading: string;
  subheading: string;
  titles: PickedTitle[];
};

type Data = { items: TrendingItem[] };

const sourceOptions: Array<{ value: TrendingSource; label: string }> = [
  { value: 'week', label: 'Trending this week' },
  { value: 'popular', label: 'Popular now' },
  { value: 'new', label: 'New this month (first aired in the chosen month)' },
];

/** The month the copy talks about: the chosen one for "new", else this one. */
function copyMonth(input: Input): string {
  return input.source === 'new' ? input.month : currentMonth();
}

type Tokens = {
  ground: string;
  text: string;
  secondary: string;
  muted: string;
  eyebrow: string;
  rank: string;
  rule: string;
  newTag: { fill: string; text: string };
};

/** Classic is the light lavender card; every other style is dark. */
function tokensFor(skin: Skin): Tokens {
  if (skin.id === 'classic') {
    return {
      ground: colors.lavender,
      text: colors.lavenderText,
      secondary: colors.lavenderSecondary,
      muted: colors.lavenderMuted,
      eyebrow: colors.lavenderEyebrow,
      rank: colors.lavenderEyebrow,
      rule: 'rgba(20,12,34,0.18)',
      newTag: { fill: colors.coral, text: colors.lavenderText },
    };
  }

  return {
    ground: skin.ground,
    text: skin.text,
    secondary: skin.textSecondary,
    muted: skin.textTertiary,
    eyebrow: skin.textSecondary,
    rank: skin.id === 'plus' ? skin.accent : skin.textSecondary,
    rule: skin.rule,
    newTag: skin.action,
  };
}

function TrendingCard({ input, data }: { input: Input; data: Data }) {
  const values = { month: monthLabel(copyMonth(input)) };
  const items = data.items.slice(0, 10);
  const skin = getSkin(input.style);
  const t = tokensFor(skin);
  const panel = skin.panel;
  // Rows on a panel need their padding back from the poster.
  const poster = panel
    ? { width: 86, height: 128 }
    : { width: 96, height: 136 };

  return (
    <CardFrame
      background={t.ground}
      color={t.text}
      style={{
        padding: '80px 72px 64px',
        display: 'flex',
        flexDirection: 'column',
        gap: panel ? 36 : 40,
      }}
    >
      {skin.id === 'classic' ? (
        <Grain opacity={0.22} blend="multiply" />
      ) : (
        <Backdrop skin={skin} posters={items} />
      )}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          borderBottom: `3px solid ${t.rule}`,
          paddingBottom: 32,
        }}
      >
        <span
          style={{
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
            color: t.eyebrow,
          }}
        >
          {fillPlaceholders(input.eyebrow, values)}
        </span>
        <div
          style={{
            fontFamily: fonts.display,
            fontWeight: 800,
            fontSize: fitFontSize(input.heading, 92, 17),
            lineHeight: 0.95,
            letterSpacing: '-0.03em',
          }}
        >
          {fillPlaceholders(input.heading, values)}
        </div>
        <span style={{ fontSize: 30, color: t.secondary }}>
          {fillPlaceholders(input.subheading, values)}
        </span>
      </div>
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(5, auto)',
          gridAutoFlow: 'column',
          columnGap: panel ? 20 : 36,
          rowGap: panel ? 16 : 26,
        }}
      >
        {items.map((item, index) => {
          const service = item.provider;

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: panel ? 16 : 20,
                minWidth: 0,
                ...(panel
                  ? {
                      padding: '10px 20px 10px 10px',
                      borderRadius: 24,
                      background: panel.fill,
                      border: `2px solid ${panel.border}`,
                    }
                  : null),
              }}
            >
              <span
                style={{
                  width: panel ? 40 : 52,
                  flexShrink: 0,
                  fontFamily: fonts.display,
                  fontWeight: 400,
                  fontSize: panel ? 44 : 52,
                  color: t.rank,
                  textAlign: panel ? 'center' : 'right',
                  fontVariantNumeric: panel ? 'tabular-nums' : undefined,
                  lineHeight: 1,
                }}
              >
                {index + 1}
              </span>
              <Poster
                path={item.posterPath}
                seed={item.id}
                size="w185"
                width={poster.width}
                height={poster.height}
                radius={panel ? 16 : 12}
              />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.display,
                    fontWeight: 700,
                    fontSize: 30,
                    lineHeight: 1.15,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.title}
                </span>
                {(service || item.isNew) && (
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 24,
                      color: t.muted,
                      minWidth: 0,
                    }}
                  >
                    {item.isNew && (
                      <span
                        style={{
                          flexShrink: 0,
                          padding: '3px 12px 4px',
                          borderRadius: 999,
                          background: t.newTag.fill,
                          color: t.newTag.text,
                          fontSize: 19,
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          lineHeight: 1.2,
                        }}
                      >
                        New
                      </span>
                    )}
                    {service && (
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {service}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: 'relative',
          marginTop: 'auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <span style={{ fontSize: 24, color: t.muted }}>
          Data: TMDB · JustWatch
        </span>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 6,
          }}
        >
          <span style={{ fontSize: 24, color: t.secondary }}>
            track yours on
          </span>
          <Wordmark size={60} color={t.text} />
        </div>
      </div>
    </CardFrame>
  );
}

export const trending: TemplateDef<Input, Data> = {
  id: 'trending',
  name: 'Most popular TV',
  description:
    'Top 10 shows with where to stream them. Fetched from TMDB or hand-picked.',
  fields: {
    style: styleField(),
    source: { kind: 'select', label: 'List', options: sourceOptions },
    month: {
      kind: 'month',
      label: 'Month',
      showWhen: (input) => input.source === 'new',
    },
    region: {
      kind: 'select',
      label: 'Streaming region',
      options: REGIONS.map((region) => ({ value: region, label: region })),
    },
    eyebrow: {
      kind: 'text',
      label: 'Eyebrow',
      help: '{month} is filled in.',
      max: 40,
    },
    heading: { kind: 'text', label: 'Heading', max: 30 },
    subheading: { kind: 'text', label: 'Subheading', max: 60 },
    titles: {
      kind: 'titles',
      label: 'Hand-picked list (optional)',
      media: 'tv',
      min: 0,
      max: 10,
      help: 'Exactly 10 shows, in order. Replaces the fetched list.',
    },
  },
  defaults: {
    style: 'classic',
    source: 'week',
    month: currentMonth(),
    region: 'DE',
    eyebrow: 'Moviest · {month}',
    heading: 'MOST POPULAR TV',
    subheading: 'Trending on TMDB, and where to stream it',
    titles: [],
  },
  validate: (input) => {
    const errors: string[] = [];
    const values = { month: monthLabel(copyMonth(input)) };

    if (input.titles.length !== 0 && input.titles.length !== 10) {
      errors.push('Hand-picked list needs exactly 10 shows (or none)');
    }

    if (
      [input.eyebrow, input.heading, input.subheading].some((text) =>
        hasPlaceholder(fillPlaceholders(text, values)),
      )
    ) {
      errors.push('Copy has an unfilled {placeholder}');
    }

    return errors;
  },
  dataKey: (input) =>
    JSON.stringify([
      input.region,
      input.titles.length
        ? input.titles.map((title) => title.id)
        : [input.source, input.source === 'new' ? input.month : null],
    ]),
  resolve: async (input) => ({
    items: await fetchTrending({
      source: input.source,
      region: input.region,
      month: input.source === 'new' ? input.month : undefined,
      ids: input.titles.length
        ? input.titles.map((title) => title.id)
        : undefined,
    }),
  }),
  slides: (input, data) => [
    {
      key: 'trending',
      label: 'Top 10',
      element: <TrendingCard input={input} data={data} />,
    },
  ],
  slug: (input) =>
    slugify(
      `${input.titles.length ? 'picked' : input.source}-${copyMonth(input)}`,
    ),
};
