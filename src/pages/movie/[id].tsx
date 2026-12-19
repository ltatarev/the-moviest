import type { ServerResponse } from 'node:http';
import { setPublicPageCache, setTitlePageCache } from '@lib/cache';
import { toTitleDetail } from '@lib/detail';
import { getTitleJsonLd } from '@lib/jsonLd';
import { getTitleDescription } from '@lib/seo';
import { toAppMediaLink } from '@lib/site';
import { getDetailEndpoint, getImageSrc } from '@lib/tmdb';
import { TitleDetailType, TitleResponseType } from '@lib/types';
import { TitleDetail } from '@modules/detail';
import { HomeLayout } from '@modules/layout';
import { Navbar } from '@modules/navbar';
import { JsonLd, Seo } from '@modules/ui';

type MovieDetailsProps = {
  detail: TitleDetailType;
};

export default function MovieDetails({ detail }: MovieDetailsProps) {
  return (
    <HomeLayout>
      <Seo
        title={detail.year ? `${detail.title} (${detail.year})` : detail.title}
        description={getTitleDescription(detail)}
        path={`/movie/${detail.id}`}
        image={getImageSrc(detail.backdropPath ?? detail.posterPath, 'w1280')}
        type="video.movie"
        appArgument={toAppMediaLink('movie', detail.id)}
      />
      <JsonLd id="title" data={getTitleJsonLd(detail)} />

      <Navbar />
      <TitleDetail detail={detail} />
    </HomeLayout>
  );
}

type ServerProps = {
  query: { id: string };
  res: ServerResponse;
};

export async function getServerSideProps({ query, res }: ServerProps) {
  const response = await fetch(getDetailEndpoint('movie', query.id), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    // Only a real 404 is kept. A TMDB outage must not hide a page for a day.
    if (response.status !== 404) {
      throw new Error(`TMDB request failed: ${response.status}`);
    }

    setPublicPageCache(res);

    return { notFound: true };
  }

  setTitlePageCache(res);

  const movie = (await response.json()) as TitleResponseType;

  return {
    props: {
      detail: toTitleDetail(movie, 'movie'),
    },
  };
}
