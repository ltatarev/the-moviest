import type { GetServerSidePropsContext } from 'next';
import { setDailyPageCache } from '@lib/cache';
import type { Faq } from '@lib/episodes';
import { getTonightJsonLd } from '@lib/jsonLd';
import { getTonightFaq } from '@lib/tonightFaq';
import {
  getSiblingPresets,
  getTonightPreset,
  type TonightPreset,
  toTonightPresetPath,
} from '@lib/tonightPresets';
import { fetchTonight } from '@lib/tonightTitles';
import type { TonightResult } from '@lib/tonightTypes';
import { HomeLayout } from '@modules/layout';
import { Navbar } from '@modules/navbar';
import { TonightView } from '@modules/tonight';
import { Breadcrumb, JsonLd, Seo } from '@modules/ui';

/** How many other presets a preset page links to. */
const SIBLINGS = 5;

type TonightPresetProps = {
  preset: TonightPreset;
  result: TonightResult;
  faq: Array<Faq>;
};

/**
 * A fixed `/tonight` page for one popular search, such as "comedy movies
 * under 100 minutes". It is indexed on its own. A query string here is
 * ignored: the filters come from the preset, and the canonical URL is the
 * bare path.
 */
export default function TonightPresetPage({
  preset,
  result,
  faq,
}: TonightPresetProps) {
  const path = toTonightPresetPath(preset);

  return (
    <HomeLayout>
      <Seo title={preset.title} description={preset.description} path={path} />
      <JsonLd
        id="tonight"
        data={getTonightJsonLd(
          { path, name: preset.heading, description: preset.description },
          result.picks,
          faq,
        )}
      />

      <Navbar />

      <div className="pt-6 sm:pt-10">
        <Breadcrumb
          items={[
            { label: 'Tonight', href: '/tonight' },
            { label: preset.label },
          ]}
        />
      </div>

      <TonightView
        result={result}
        heading={{
          eyebrow: 'Tonight',
          title: preset.heading,
          description: preset.description,
        }}
        faq={faq}
        related={[
          ...getSiblingPresets(preset, SIBLINGS).map((item) => ({
            href: toTonightPresetPath(item),
            label: item.label,
          })),
          { href: '/tonight', label: 'Any film tonight' },
        ]}
      />
    </HomeLayout>
  );
}

export async function getServerSideProps({
  params,
  res,
}: GetServerSidePropsContext) {
  const preset = getTonightPreset(String(params?.preset ?? ''));

  if (!preset) {
    return { notFound: true };
  }

  const now = new Date();

  setDailyPageCache(res, now);
  const result = await fetchTonight(preset.filters, now);

  return {
    props: {
      preset,
      result,
      faq: getTonightFaq(result.filters, result.picks),
    },
  };
}
