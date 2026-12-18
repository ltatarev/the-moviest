import type { GetServerSidePropsContext } from 'next';
import { setDailyPageCache } from '@lib/cache';
import type { Faq } from '@lib/episodes';
import { getTonightJsonLd } from '@lib/jsonLd';
import {
  describeTonightFilters,
  isDefaultTonightFilters,
  parseTonightQuery,
  toTonightHref,
} from '@lib/tonight';
import { getTonightFaq } from '@lib/tonightFaq';
import {
  findTonightPreset,
  TONIGHT_PRESETS,
  toTonightPresetPath,
} from '@lib/tonightPresets';
import { fetchTonight } from '@lib/tonightTitles';
import type { TonightResult } from '@lib/tonightTypes';
import { isCanonicalTonightQuery } from '@lib/tonightUrl';
import { HomeLayout } from '@modules/layout';
import { Navbar } from '@modules/navbar';
import { TonightView } from '@modules/tonight';
import { JsonLd, Seo } from '@modules/ui';

const PATH = '/tonight';

type TonightPageProps = {
  result: TonightResult;
  /** True for the default filters: the one indexed form of this page. */
  isDefault: boolean;
  title: string;
  heading: { eyebrow: string; title: string; description: string };
  faq: Array<Faq>;
};

/**
 * What to watch tonight: one pick and its runners-up for the filters in the
 * URL. Only the default page is indexed. Every other set of filters is
 * `noindex, follow` with `/tonight` as canonical, and the fixed presets at
 * `/tonight/[preset]` are the indexed pages for popular searches.
 */
export default function Tonight({
  result,
  isDefault,
  title,
  heading,
  faq,
}: TonightPageProps) {
  return (
    <HomeLayout>
      <Seo
        title={title}
        description={heading.description}
        path={PATH}
        noIndex={!isDefault}
      />
      <JsonLd
        id="tonight"
        data={getTonightJsonLd(
          { path: PATH, name: heading.title, description: heading.description },
          result.picks,
          faq,
        )}
      />

      <Navbar />

      <TonightView
        result={result}
        heading={heading}
        faq={faq}
        related={TONIGHT_PRESETS.map((preset) => ({
          href: toTonightPresetPath(preset),
          label: preset.label,
        }))}
      />
    </HomeLayout>
  );
}

export async function getServerSideProps({
  query,
  resolvedUrl,
  res,
}: GetServerSidePropsContext) {
  const filters = parseTonightQuery(query);
  const preset = findTonightPreset(filters);

  // One set of filters has one URL. The redirects are temporary: presets are
  // editorial and may change, and a cached permanent redirect would outlive
  // that. These URLs are not indexed, so a permanent one would gain nothing.
  if (preset) {
    return {
      redirect: { destination: toTonightPresetPath(preset), permanent: false },
    };
  }

  if (!isCanonicalTonightQuery(resolvedUrl.split('?')[1] ?? '', filters)) {
    return {
      redirect: { destination: toTonightHref(filters), permanent: false },
    };
  }

  const now = new Date();

  setDailyPageCache(res, now);
  const result = await fetchTonight(filters, now);
  const isDefault = isDefaultTonightFilters(filters);
  const phrase = describeTonightFilters(filters);
  const lower = `${phrase.charAt(0).toLowerCase()}${phrase.slice(1)}`;

  return {
    props: {
      result,
      isDefault,
      title: isDefault ? 'What to watch tonight' : `${phrase} to watch tonight`,
      heading: isDefault
        ? {
            eyebrow: 'Tonight',
            title: 'What to watch tonight',
            description:
              "One pick for tonight from The Movie Database's catalog, with runners-up and where to stream them. Set the filters for another pick.",
          }
        : {
            eyebrow: 'Tonight',
            title: `${phrase} for tonight`,
            description: `One pick from popular ${lower} on The Movie Database, with runners-up and where to stream them. A new pick each day.`,
          },
      faq: getTonightFaq(result.filters, result.picks),
    },
  };
}
