import {
  ACTORS,
  DIRECTORS,
  MOVIES,
  PRODUCERS,
  type Actor,
  type Director,
  type Movie,
  type Producer,
} from '../data/tfiData.ts';

export interface EnrichedArchivePayload {
  movies: Movie[];
  actors: Actor[];
  directors: Director[];
  producers: Producer[];
  wikiEnrichedCount: number;
  cachedAt: string;
}

interface WikiSummaryResult {
  imageUrl?: string;
  extract?: string;
}

interface WikiRestSummaryResponse {
  title?: string;
  extract?: string;
  originalimage?: { source?: string; width?: number; height?: number };
  thumbnail?: { source?: string; width?: number; height?: number };
}

interface MediaWikiQueryPage {
  title?: string;
  thumbnail?: { source?: string };
  original?: { source?: string };
  extract?: string;
}

interface MediaWikiQueryResponse {
  query?: {
    pages?: Record<string, MediaWikiQueryPage>;
  };
}

const WIKI_USER_AGENT = 'TFIArchiveWebApp/1.0 (https://tfi-archive.local)';
const CACHE_TTL_MS = 86_400_000; // 24-hour server cache (equivalent to revalidate: 86400)

let cachedArchive: { data: EnrichedArchivePayload; expiresAt: number } | null = null;
let inflightPromise: Promise<EnrichedArchivePayload> | null = null;

function isTrustedWikimediaImage(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'upload.wikimedia.org' ||
      host.endsWith('.wikimedia.org') ||
      host.endsWith('.wikipedia.org')
    );
  } catch {
    return false;
  }
}

function isUsableRasterImage(url: string): boolean {
  const lower = url.toLowerCase();
  // Avoid generic vector icons or tiny Wiki emblems for posters/portraits
  if (lower.endsWith('.svg') || lower.includes('.svg.png')) return false;
  return true;
}

async function fetchWikiRestSummary(wikiTitle: string): Promise<WikiSummaryResult | null> {
  const encodedTitle = encodeURIComponent(wikiTitle);
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': WIKI_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as WikiRestSummaryResponse;

    const candidates = [data.originalimage?.source, data.thumbnail?.source];
    const imageUrl = candidates.find(
      (candidate): candidate is string =>
        isTrustedWikimediaImage(candidate) && isUsableRasterImage(candidate)
    );

    return {
      imageUrl,
      extract: typeof data.extract === 'string' && data.extract.trim() ? data.extract.trim() : undefined,
    };
  } catch {
    return null;
  }
}

async function fetchMediaWikiFallback(wikiTitle: string): Promise<WikiSummaryResult | null> {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('titles', wikiTitle.replace(/_/g, ' '));
  url.searchParams.set('redirects', '1');
  url.searchParams.set('prop', 'pageimages|extracts');
  url.searchParams.set('piprop', 'original|thumbnail');
  url.searchParams.set('pithumbsize', '900');
  url.searchParams.set('exintro', '1');
  url.searchParams.set('explaintext', '1');
  url.searchParams.set('format', 'json');

  try {
    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': WIKI_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as MediaWikiQueryResponse;
    const pages = data.query?.pages ? Object.values(data.query.pages) : [];
    const page = pages[0];
    if (!page) return null;

    const candidates = [page.original?.source, page.thumbnail?.source];
    const imageUrl = candidates.find(
      (candidate): candidate is string =>
        isTrustedWikimediaImage(candidate) && isUsableRasterImage(candidate)
    );

    return {
      imageUrl,
      extract: typeof page.extract === 'string' && page.extract.trim() ? page.extract.trim() : undefined,
    };
  } catch {
    return null;
  }
}

async function fetchTeluguWikiFallback(wikiTitle: string): Promise<string | undefined> {
  try {
    const langUrl = new URL('https://en.wikipedia.org/w/api.php');
    langUrl.searchParams.set('action', 'query');
    langUrl.searchParams.set('titles', wikiTitle.replace(/_/g, ' '));
    langUrl.searchParams.set('redirects', '1');
    langUrl.searchParams.set('prop', 'langlinks');
    langUrl.searchParams.set('lllang', 'te');
    langUrl.searchParams.set('format', 'json');

    const langRes = await fetch(langUrl.toString(), {
      headers: { 'User-Agent': WIKI_USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!langRes.ok) return undefined;

    const langData = (await langRes.json()) as {
      query?: { pages?: Record<string, { langlinks?: Array<{ '*'?: string }> }> };
    };
    const page = langData.query?.pages ? Object.values(langData.query.pages)[0] : undefined;
    const teTitle = page?.langlinks?.[0]?.['*'];
    if (!teTitle) return undefined;

    const teRes = await fetch(
      `https://te.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(teTitle)}`,
      {
        headers: { 'User-Agent': WIKI_USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!teRes.ok) return undefined;
    const teData = (await teRes.json()) as WikiRestSummaryResponse;
    const candidates = [teData.originalimage?.source, teData.thumbnail?.source];
    return candidates.find(
      (candidate): candidate is string =>
        isTrustedWikimediaImage(candidate) && isUsableRasterImage(candidate)
    );
  } catch {
    return undefined;
  }
}

async function fetchWikiMedia(wikiTitle: string): Promise<WikiSummaryResult> {
  const restResult = await fetchWikiRestSummary(wikiTitle);
  if (restResult?.imageUrl) {
    return restResult;
  }

  const fallback = await fetchMediaWikiFallback(wikiTitle);
  const imageUrl = fallback?.imageUrl ?? restResult?.imageUrl ?? (await fetchTeluguWikiFallback(wikiTitle));
  return {
    imageUrl,
    extract: restResult?.extract ?? fallback?.extract,
  };
}

/**
 * Concurrency-limited batch helper so we respect Wikimedia's fair-use rate limits cleanly.
 */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

export async function getWikiEnrichedArchiveData(): Promise<EnrichedArchivePayload> {
  if (cachedArchive && Date.now() < cachedArchive.expiresAt) {
    return cachedArchive.data;
  }

  if (inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      let wikiEnrichedCount = 0;

      // Collect unique wikiTitles across all 4 entities to avoid redundant fetches
      const uniqueTitles = Array.from(
        new Set([
          ...MOVIES.map((m) => m.wikiTitle),
          ...ACTORS.map((a) => a.wikiTitle),
          ...DIRECTORS.map((d) => d.wikiTitle),
          ...PRODUCERS.map((p) => p.wikiTitle),
        ])
      );

      const mediaEntries = await mapWithConcurrency(uniqueTitles, 6, async (title) => {
        const result = await fetchWikiMedia(title);
        return [title, result] as const;
      });

      const mediaMap = new Map<string, WikiSummaryResult>(mediaEntries);

      const movies: Movie[] = MOVIES.map((movie) => {
        const media = mediaMap.get(movie.wikiTitle);
        if (!media?.imageUrl && !media?.extract) return movie;
        if (media.imageUrl) wikiEnrichedCount += 1;

        return {
          ...movie,
          posterUrl: media.imageUrl ?? movie.posterUrl,
          // Keep high-res wide backdrop artwork if we already have a curated cinematic plate,
          // or fall back to the extracted poster if no backdrop existed.
          backdropUrl: movie.backdropUrl ?? media.imageUrl,
          cropPosterMargin: media.imageUrl ? false : movie.cropPosterMargin,
          wikiExtract: media.extract,
        };
      });

      const actors: Actor[] = ACTORS.map((actor) => {
        const media = mediaMap.get(actor.wikiTitle);
        if (!media?.imageUrl && !media?.extract) return actor;
        if (media.imageUrl) wikiEnrichedCount += 1;

        return {
          ...actor,
          portraitUrl: media.imageUrl ?? actor.portraitUrl,
          wikiExtract: media.extract,
        };
      });

      const directors: Director[] = DIRECTORS.map((director) => {
        const media = mediaMap.get(director.wikiTitle);
        if (!media?.imageUrl && !media?.extract) return director;
        if (media.imageUrl) wikiEnrichedCount += 1;

        return {
          ...director,
          portraitUrl: media.imageUrl ?? director.portraitUrl,
          wikiExtract: media.extract,
        };
      });

      const producers: Producer[] = PRODUCERS.map((producer) => {
        const media = mediaMap.get(producer.wikiTitle);
        if (!media?.imageUrl && !media?.extract) return producer;
        if (media.imageUrl) wikiEnrichedCount += 1;

        return {
          ...producer,
          coverUrl: producer.coverUrl ?? media.imageUrl,
          wikiExtract: media.extract,
        };
      });

      const payload: EnrichedArchivePayload = {
        movies,
        actors,
        directors,
        producers,
        wikiEnrichedCount,
        cachedAt: new Date().toISOString(),
      };

      // Cache for 24h when Wikimedia succeeded, or 5 min if network was temporarily unavailable
      const ttl = wikiEnrichedCount > 0 ? CACHE_TTL_MS : 300_000;
      cachedArchive = {
        data: payload,
        expiresAt: Date.now() + ttl,
      };

      return payload;
    } catch {
      return {
        movies: MOVIES,
        actors: ACTORS,
        directors: DIRECTORS,
        producers: PRODUCERS,
        wikiEnrichedCount: 0,
        cachedAt: new Date().toISOString(),
      };
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}
