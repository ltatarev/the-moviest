import type { Region, TitleDetails } from '@lib/studio/types';
import { REGIONS } from '@lib/studio/types';
import { fetchTitle } from '../api';
import {
  AccentText,
  Backdrop,
  CardFrame,
  ProviderPills,
  Wordmark,
} from '../components/Card';
import { Poster } from '../components/Poster';
import {
  fillPlaceholders,
  fitFontSize,
  hasPlaceholder,
  slugify,
} from '../text';
import { getSkin, styleField, type CardStyleId, type Skin } from '../styles';
import { colors, fonts } from '../theme';
import type { PickedTitle, SlideDef, TemplateDef } from '../types';

type Images = '1' | '2';

type Input = {
  style: CardStyleId;
  region: Region;
  eyebrow: string;
  heading: string;
  images: Images;
  titles: PickedTitle[];
};

type Data = { details: TitleDetails[] };

const HERO_HEIGHT = 640;
const COVER_TILES = 6;

const regionOptions = REGIONS.map((region) => ({
  value: region,
  label: region,
}));

/** Classic uses the app's dark ground; the other styles bring their own. */
function groundOf(skin: Skin): string {
  return skin.id === 'classic' ? colors.ground : skin.ground;
}

function headingOf(input: Input): string {
  return fillPlaceholders(input.heading, {
    count: input.titles.length ? String(input.titles.length) : undefined,
  });
}

/** Backdrop first, then the extra stills. The slide shows `count` of them. */
export function imagesFor(title: TitleDetails, count: number): string[] {
  return [title.backdropPath, ...title.stills]
    .filter((path): path is string => Boolean(path))
    .slice(0, count);
}

/** Cover tiles: every backdrop first, then the stills, up to `COVER_TILES`. */
export function coverImages(details: TitleDetails[]): Array<{
  path: string | null;
  id: number;
}> {
  const all = [
    ...details.map((title) => ({ path: title.backdropPath, id: title.id })),
    ...details.flatMap((title) =>
      title.stills.map((path) => ({ path, id: title.id })),
    ),
  ].filter((image) => image.path);
  const tiles = all.slice(0, COVER_TILES);

  // Too few images: keep the grid full with the per-title gradient.
  while (tiles.length < COVER_TILES) {
    tiles.push({
      path: null,
      id: details[tiles.length % details.length]?.id ?? 0,
    });
  }

  return tiles;
}

/* ---------- slides ---------- */

function Cover({ input, data }: { input: Input; data: Data }) {
  const skin = getSkin(input.style);
  const heading = headingOf(input);
  const tiles = coverImages(data.details);

  return (
    <CardFrame
      background={groundOf(skin)}
      color={skin.text}
      style={{ padding: '72px 72px 64px' }}
    >
      <Backdrop skin={skin} posters={data.details} />
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 16,
        }}
      >
        {tiles.map((tile, index) => (
          <Poster
            key={index}
            path={tile.path}
            seed={tile.id}
            size="w780"
            width="100%"
            height={236}
            radius={20}
          />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          bottom: 64,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
        }}
      >
        <span
          style={{
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
            color: skin.textSecondary,
          }}
        >
          {input.eyebrow}
        </span>
        <div
          style={{
            fontFamily: fonts.display,
            fontWeight: 800,
            fontSize: fitFontSize(heading, 112, 22),
            lineHeight: 0.98,
            letterSpacing: '-0.03em',
          }}
        >
          <AccentText text={heading} accentColor={skin.accent} />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}
        >
          <span style={{ fontSize: 24, color: skin.textTertiary }}>
            Swipe for where to stream each one
          </span>
          <Wordmark size={48} color={skin.text} />
        </div>
      </div>
    </CardFrame>
  );
}

function PickSlide({
  title,
  picked,
  index,
  total,
  input,
}: {
  title: TitleDetails;
  picked?: PickedTitle;
  index: number;
  total: number;
  input: Input;
}) {
  const skin = getSkin(input.style);
  const ground = groundOf(skin);
  const scrim = skin.id === 'classic' ? '11, 7, 22' : skin.scrim;
  const images = imagesFor(title, Number(input.images));
  // With no image at all, one gradient block keeps the layout.
  const hero = images.length ? images : [null];
  const meta = [
    title.year,
    title.maker,
    title.voteAverage !== null ? `★ ${title.voteAverage.toFixed(1)}` : null,
  ].filter(Boolean);
  const note = picked?.note?.trim();

  return (
    <CardFrame background={ground} color={skin.text}>
      <Backdrop skin={skin} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: HERO_HEIGHT,
          display: 'flex',
          gap: 8,
        }}
      >
        {hero.map((path, position) => (
          <Poster
            key={position}
            path={path}
            seed={title.id}
            size="w1280"
            width="100%"
            height={HERO_HEIGHT}
            radius={0}
            style={{ flexShrink: 1, minWidth: 0 }}
          />
        ))}
      </div>
      <div
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: HERO_HEIGHT,
          background: `linear-gradient(to bottom, rgba(${scrim},0.55) 0%, rgba(${scrim},0) 22%, rgba(${scrim},0) 50%, ${ground} 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Wordmark size={36} color="#FFFFFF" weight={700} />
        <span
          style={{
            padding: '10px 24px',
            borderRadius: 999,
            background: 'rgba(14, 10, 22, 0.62)',
            border: '2px solid rgba(255, 255, 255, 0.18)',
            color: '#FFFFFF',
            fontSize: 26,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {index + 1} / {total}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          bottom: 72,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span
            style={{
              fontFamily: fonts.display,
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1,
              color: skin.accent,
            }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <div
            style={{
              fontFamily: fonts.display,
              fontWeight: 800,
              fontSize: fitFontSize(title.title, 104, 16),
              lineHeight: 1,
              letterSpacing: '-0.03em',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {title.title}
          </div>
          {meta.length > 0 && (
            <span style={{ fontSize: 30, color: skin.textSecondary }}>
              {meta.join(' · ')}
            </span>
          )}
        </div>
        {note && (
          <p
            style={{
              margin: 0,
              fontSize: 36,
              lineHeight: 1.4,
              color: skin.textQuote,
              fontStyle: 'italic',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {note}
          </p>
        )}
        <ProviderPills
          names={title.providers.slice(0, 3).map((provider) => provider.name)}
          skin={skin}
        />
        <span style={{ fontSize: 20, color: skin.textTertiary }}>
          Data: TMDB{title.providers.length ? ' · JustWatch' : ''}
        </span>
      </div>
    </CardFrame>
  );
}

/* ---------- definition ---------- */

export const picks: TemplateDef<Input, Data> = {
  id: 'picks',
  name: 'Picks list',
  description:
    'Carousel: a cover, then one slide per title with stills, a note and where to stream it.',
  fields: {
    style: styleField(),
    region: {
      kind: 'select',
      label: 'Streaming region',
      options: regionOptions,
    },
    eyebrow: { kind: 'text', label: 'Eyebrow', max: 40 },
    heading: {
      kind: 'text',
      label: 'Heading',
      help: 'Wrap words in *asterisks* for the accent. {count} is the number of titles.',
      max: 70,
    },
    images: {
      kind: 'select',
      label: 'Images per title',
      options: [
        { value: '1', label: '1 (the main backdrop)' },
        { value: '2', label: '2 (backdrop and one more still)' },
      ],
    },
    titles: {
      kind: 'titles',
      label: 'Titles',
      media: 'multi',
      min: 3,
      max: 10,
      withNote: true,
      help: 'In order. The note is your one-line reason.',
    },
  },
  defaults: {
    style: 'classic',
    region: 'DE',
    eyebrow: 'Moviest picks',
    heading: '{count} addictive *sci-fi mystery* shows',
    images: '2',
    titles: [],
  },
  validate: (input) =>
    hasPlaceholder(headingOf(input))
      ? ['Heading has an unfilled {placeholder}']
      : [],
  dataKey: (input) =>
    JSON.stringify([
      input.region,
      input.titles.map((title) => `${title.media}:${title.id}`),
    ]),
  resolve: async (input) => ({
    details: await Promise.all(
      input.titles.map((title) =>
        fetchTitle(title.media, title.id, input.region),
      ),
    ),
  }),
  slides: (input, data) => {
    const slides: SlideDef[] = [
      {
        key: 'cover',
        label: 'Cover',
        element: <Cover input={input} data={data} />,
      },
      ...data.details.map((title, index) => ({
        key: `pick-${title.media}-${title.id}`,
        label: title.title,
        element: (
          <PickSlide
            title={title}
            picked={input.titles.find(
              (picked) =>
                picked.id === title.id && picked.media === title.media,
            )}
            index={index}
            total={data.details.length}
            input={input}
          />
        ),
      })),
    ];

    return slides;
  },
  slug: (input) => slugify(headingOf(input).replace(/\*/g, '')),
};
