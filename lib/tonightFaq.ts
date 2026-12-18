import type { Faq } from './episodes';
import {
  describeTonightFilters,
  isDefaultTonightFilters,
  normalizeTonightFilters,
  TMDB_GENRE_CATALOG,
  TONIGHT_GENRE_LEAD,
  TONIGHT_GENRE_NAMES,
  TONIGHT_GENRE_RULED_OUT,
  TONIGHT_LABELS,
  TONIGHT_LENGTH_MAX_MINUTES,
  TONIGHT_MOOD_WEIGHTS,
} from './tonight';
import type { TonightFilters, TonightPick } from './tonightTypes';

/**
 * The questions on `/tonight` and its preset pages, answered from the page
 * itself. The FAQPage JSON-LD repeats them word for word.
 *
 * App facts follow the App Store listing: in the app, Tonight's pick chooses
 * from your own watchlist, can start from what you watched lately, and is
 * part of Moviest Plus. Do not add another.
 */

/** How many runners-up the first answer names. */
const RUNNERS_UP = 3;

/** A genre at this lean or more counts toward a mood in the answer. */
const LEANS_IN = 1.5;

/** A genre at this lean or less counts against a mood in the answer. */
const LEANS_OUT = -2;

/** "a", "a and b", "a, b and c". */
function joinWith(words: Array<string>, last: 'and' | 'or'): string {
  return words.length <= 1
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}`;
}

function nameOf(pick: TonightPick): string {
  return pick.year ? `${pick.title} (${pick.year})` : pick.title;
}

/** Today's pick and the first runners-up, or null when nothing fits. */
function getAnswer(
  filters: TonightFilters,
  picks: Array<TonightPick>,
): Faq | null {
  const [pick, ...rest] = picks;

  if (!pick) {
    return null;
  }

  const phrase = describeTonightFilters(filters);
  const question = isDefaultTonightFilters(filters)
    ? 'What should I watch tonight?'
    : `Which ${phrase.charAt(0).toLowerCase()}${phrase.slice(1)} can I watch tonight?`;
  const runners = rest.slice(0, RUNNERS_UP).map(nameOf);
  const answer = [
    `Today's pick is ${nameOf(pick)}.`,
    runners.length > 0 && `The runners-up include ${joinWith(runners, 'and')}.`,
  ]
    .filter(Boolean)
    .join(' ');

  return { question, answer };
}

/** Names that exist for the medium, so a film answer names film genres. */
function namesFor(
  filters: TonightFilters,
  names: ReadonlyArray<string>,
): Array<string> {
  const catalog = TMDB_GENRE_CATALOG[filters.medium];

  return names.filter((name) => catalog[name] !== undefined);
}

/** What a genre filter or a mood lets through, from the same tables. */
function getFitQuestion(filters: TonightFilters): Faq | null {
  const kind = filters.medium === 'tv' ? 'show' : 'film';
  const kinds = filters.medium === 'tv' ? 'shows' : 'films';

  if (filters.mood) {
    const weights = Object.entries(TONIGHT_MOOD_WEIGHTS[filters.mood]);
    const toward = namesFor(
      filters,
      weights.filter(([, weight]) => weight >= LEANS_IN).map(([name]) => name),
    );
    const against = namesFor(
      filters,
      weights.filter(([, weight]) => weight <= LEANS_OUT).map(([name]) => name),
    );

    return {
      question: `Which ${kinds} count as ${TONIGHT_LABELS.mood[filters.mood]}?`,
      answer: [
        `A ${kind} fits by the sum of its genres on The Movie Database.`,
        toward.length > 0 && `${joinWith(toward, 'and')} count toward it.`,
        against.length > 0 && `${joinWith(against, 'and')} count against it.`,
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (filters.genres.length !== 1) {
    return null;
  }

  const [genre] = filters.genres;
  const names = namesFor(filters, TONIGHT_GENRE_NAMES[genre]);
  const ruledOut = namesFor(filters, TONIGHT_GENRE_RULED_OUT[genre] ?? []);

  return {
    question: `Which ${kinds} count as ${TONIGHT_LABELS.genre[genre]}?`,
    answer: [
      `A ${kind} whose first ${TONIGHT_GENRE_LEAD} genres on The Movie Database include ${joinWith(names, 'or')}.`,
      ruledOut.length > 0 &&
        `A ${kind} that is also ${joinWith(ruledOut, 'or')} is left out.`,
    ]
      .filter(Boolean)
      .join(' '),
  };
}

/** How long the titles are, when a length is set. */
function getLengthQuestion(filters: TonightFilters): Faq | null {
  if (filters.length === 'any') {
    return null;
  }

  const minutes = TONIGHT_LENGTH_MAX_MINUTES[filters.length];

  return filters.medium === 'tv'
    ? {
        question: 'How long are the episodes?',
        answer: `Each show has episodes of ${minutes} minutes or less, by its episode runtime on The Movie Database.`,
      }
    : {
        question: 'How long are the films?',
        answer: `Each film runs ${minutes} minutes or less, by its runtime on The Movie Database.`,
      };
}

function getChosenQuestion(filters: TonightFilters): Faq {
  const isTv = filters.medium === 'tv';

  return {
    question: "How is tonight's pick chosen?",
    answer: [
      `The page asks The Movie Database for popular ${isTv ? 'shows' : 'films'} that fit the filters.`,
      'It draws one at random, and a title with a higher score has a better chance.',
      !isTv && 'A film still only in cinemas is left out.',
      'The pick changes at midnight UTC.',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

const FREE_QUESTION: Faq = {
  question: 'Is it free?',
  answer:
    'Yes. The page is free, needs no account and stores nothing about you.',
};

const STREAMING_QUESTION: Faq = {
  question: 'Where does the streaming information come from?',
  answer:
    'From JustWatch, through The Movie Database. Offers differ by country and change often.',
};

const APP_QUESTION: Faq = {
  question: "How is Tonight's pick in the Moviest app different?",
  answer:
    "This page picks from the whole catalog and knows nothing about you. In the Moviest app, Tonight's pick chooses from your own watchlist, and it can also start from what you watched lately. It is part of Moviest Plus, a paid plan. The app itself is free, for iPhone and iPad.",
};

/**
 * The questions for one set of filters. The default page answers the general
 * questions; a page with filters answers what those filters let through.
 */
export function getTonightFaq(
  asked: TonightFilters,
  picks: Array<TonightPick>,
): Array<Faq> {
  const filters = normalizeTonightFilters(asked);
  const answer = getAnswer(filters, picks);

  const questions = isDefaultTonightFilters(filters)
    ? [
        answer,
        getChosenQuestion(filters),
        FREE_QUESTION,
        STREAMING_QUESTION,
        APP_QUESTION,
      ]
    : [
        answer,
        getFitQuestion(filters),
        getLengthQuestion(filters),
        getChosenQuestion(filters),
        APP_QUESTION,
      ];

  return questions.filter((item): item is Faq => item !== null);
}
