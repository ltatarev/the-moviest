import { describe, expect, it } from 'vitest';
import { DEFAULT_TONIGHT_FILTERS } from './tonight';
import { getTonightFaq } from './tonightFaq';
import { getTonightPreset } from './tonightPresets';
import type { TonightPick } from './tonightTypes';

function pick(id: number, title: string, year = '2020'): TonightPick {
  return {
    id,
    type: 'movie',
    title,
    year,
    overview: '',
    posterPath: '/p.jpg',
    backdropPath: null,
    genres: ['Comedy'],
    score: 70,
  };
}

const picks = [
  pick(1, 'Palm Springs'),
  pick(2, 'Game Night', '2018'),
  pick(3, 'Booksmart', '2019'),
  pick(4, 'The Nice Guys', '2016'),
  pick(5, 'Barbie', '2023'),
];

describe('getTonightFaq', () => {
  it('answers the default page with the pick first', () => {
    const faq = getTonightFaq(DEFAULT_TONIGHT_FILTERS, picks);

    expect(faq.map((item) => item.question)).toEqual([
      'What should I watch tonight?',
      "How is tonight's pick chosen?",
      'Is it free?',
      'Where does the streaming information come from?',
      "How is Tonight's pick in the Moviest app different?",
    ]);
    expect(faq[0].answer).toBe(
      "Today's pick is Palm Springs (2020). The runners-up include Game Night (2018), Booksmart (2019) and The Nice Guys (2016).",
    );
  });

  it('leaves out the answer when nothing fits', () => {
    const faq = getTonightFaq(DEFAULT_TONIGHT_FILTERS, []);

    expect(faq[0].question).toBe("How is tonight's pick chosen?");
  });

  it('explains the genre and the length of a preset', () => {
    const preset = getTonightPreset('comedy-movies-under-100-minutes')!;
    const faq = getTonightFaq(preset.filters, picks);

    expect(faq.slice(0, 3)).toEqual([
      {
        question: 'Which comedy films under 100 minutes can I watch tonight?',
        answer: expect.stringContaining('Palm Springs (2020)'),
      },
      {
        question: 'Which films count as Comedy?',
        answer:
          'A film whose first 2 genres on The Movie Database include Comedy. A film that is also Horror is left out.',
      },
      {
        question: 'How long are the films?',
        answer:
          'Each film runs 100 minutes or less, by its runtime on The Movie Database.',
      },
    ]);
  });

  it('explains a mood from its weights, with film genres only', () => {
    const preset = getTonightPreset('feel-good-movies')!;
    const fit = getTonightFaq(preset.filters, picks)[1];

    expect(fit).toEqual({
      question: 'Which films count as Something light?',
      answer:
        'A film fits by the sum of its genres on The Movie Database. Animation, Comedy and Family count toward it. Horror, Thriller and War count against it.',
    });
  });

  it('does not mention cinemas for shows', () => {
    const preset = getTonightPreset('short-tv-shows-under-30-minutes')!;
    const faq = getTonightFaq(preset.filters, picks);
    const chosen = faq.find(
      (item) => item.question === "How is tonight's pick chosen?",
    );

    expect(chosen?.answer).not.toContain('cinemas');
    expect(faq).toContainEqual({
      question: 'How long are the episodes?',
      answer:
        'Each show has episodes of 30 minutes or less, by its episode runtime on The Movie Database.',
    });
  });

  it('names only the app facts on the App Store listing', () => {
    const app = getTonightFaq(DEFAULT_TONIGHT_FILTERS, picks).at(-1);

    expect(app?.answer).toContain('your own watchlist');
    expect(app?.answer).toContain('Moviest Plus');
    expect(app?.answer).toContain('free, for iPhone and iPad');
  });
});
