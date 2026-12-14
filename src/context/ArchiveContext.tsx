import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ACTORS,
  DIRECTORS,
  MOVIES,
  PRODUCERS,
  type Actor,
  type CastMember,
  type Director,
  type Movie,
  type Producer,
} from '../data/tfiData';

export interface ArchiveMovieWithRelations {
  movie: Movie;
  director?: Director;
  producer?: Producer;
  resolvedCast: Array<CastMember & { actor?: Actor }>;
}

export interface ArchiveActorFilmographyEntry {
  movie: Movie;
  roleName: string;
  director?: Director;
}

export interface ArchiveDirectorCollaborators {
  actors: Array<{ actor: Actor; count: number; films: string[] }>;
  producers: Array<{ producer: Producer; count: number; films: string[] }>;
}

export interface ArchiveSearchResults {
  movies: Movie[];
  actors: Actor[];
  directors: Director[];
  producers: Producer[];
}

export interface ArchiveContextValue {
  movies: Movie[];
  actors: Actor[];
  directors: Director[];
  producers: Producer[];
  wikiEnrichedCount: number;
  getMovieBySlug: (slug: string) => Movie | undefined;
  getActorBySlug: (slug: string) => Actor | undefined;
  getDirectorBySlug: (slug: string) => Director | undefined;
  getProducerBySlug: (slug: string) => Producer | undefined;
  getMoviesByDirector: (directorSlug: string) => Movie[];
  getMoviesByProducer: (producerSlug: string) => Movie[];
  getMoviesByActor: (actorSlug: string) => ArchiveActorFilmographyEntry[];
  getMovieWithRelations: (slug: string) => ArchiveMovieWithRelations | undefined;
  getDirectorCollaborators: (directorSlug: string) => ArchiveDirectorCollaborators;
  getAllGenres: () => string[];
  searchArchive: (query: string) => ArchiveSearchResults;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

interface ArchiveApiResponse {
  movies?: Movie[];
  actors?: Actor[];
  directors?: Director[];
  producers?: Producer[];
  wikiEnrichedCount?: number;
}

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const [movies, setMovies] = useState<Movie[]>(MOVIES);
  const [actors, setActors] = useState<Actor[]>(ACTORS);
  const [directors, setDirectors] = useState<Director[]>(DIRECTORS);
  const [producers, setProducers] = useState<Producer[]>(PRODUCERS);
  const [wikiEnrichedCount, setWikiEnrichedCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function hydrateArchive() {
      try {
        const res = await fetch('/api/archive', {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const payload = (await res.json()) as ArchiveApiResponse;
        if (Array.isArray(payload.movies) && payload.movies.length > 0) {
          setMovies(payload.movies);
        }
        if (Array.isArray(payload.actors) && payload.actors.length > 0) {
          setActors(payload.actors);
        }
        if (Array.isArray(payload.directors) && payload.directors.length > 0) {
          setDirectors(payload.directors);
        }
        if (Array.isArray(payload.producers) && payload.producers.length > 0) {
          setProducers(payload.producers);
        }
        if (typeof payload.wikiEnrichedCount === 'number') {
          setWikiEnrichedCount(payload.wikiEnrichedCount);
        }
      } catch {
        // Keep local relational archive data seamlessly on network/abort errors
      }
    }

    hydrateArchive();
    return () => controller.abort();
  }, []);

  const value = useMemo<ArchiveContextValue>(() => {
    const movieMap = new Map(movies.map((m) => [m.slug, m]));
    const actorMap = new Map(actors.map((a) => [a.slug, a]));
    const directorMap = new Map(directors.map((d) => [d.slug, d]));
    const producerMap = new Map(producers.map((p) => [p.slug, p]));

    const getMovieBySlug = (slug: string) => movieMap.get(slug);
    const getActorBySlug = (slug: string) => actorMap.get(slug);
    const getDirectorBySlug = (slug: string) => directorMap.get(slug);
    const getProducerBySlug = (slug: string) => producerMap.get(slug);

    const getMoviesByDirector = (directorSlug: string) =>
      movies.filter((m) => m.directorSlug === directorSlug).sort((a, b) => a.year - b.year);

    const getMoviesByProducer = (producerSlug: string) =>
      movies.filter((m) => m.producerSlug === producerSlug).sort((a, b) => a.year - b.year);

    const getMoviesByActor = (actorSlug: string): ArchiveActorFilmographyEntry[] => {
      const entries: ArchiveActorFilmographyEntry[] = [];
      for (const movie of movies) {
        const castMatch = movie.cast.find((c) => c.actorSlug === actorSlug);
        if (castMatch) {
          entries.push({
            movie,
            roleName: castMatch.roleName,
            director: directorMap.get(movie.directorSlug),
          });
        }
      }
      return entries.sort((a, b) => a.movie.year - b.movie.year);
    };

    const getMovieWithRelations = (slug: string): ArchiveMovieWithRelations | undefined => {
      const movie = movieMap.get(slug);
      if (!movie) return undefined;
      return {
        movie,
        director: directorMap.get(movie.directorSlug),
        producer: producerMap.get(movie.producerSlug),
        resolvedCast: movie.cast.map((member) => ({
          ...member,
          actor: member.actorSlug ? actorMap.get(member.actorSlug) : undefined,
        })),
      };
    };

    const getDirectorCollaborators = (directorSlug: string): ArchiveDirectorCollaborators => {
      const films = getMoviesByDirector(directorSlug);
      const colActorMap = new Map<string, { actor: Actor; count: number; films: string[] }>();
      const colProducerMap = new Map<string, { producer: Producer; count: number; films: string[] }>();

      for (const film of films) {
        const producer = producerMap.get(film.producerSlug);
        if (producer) {
          const existing = colProducerMap.get(producer.slug);
          if (existing) {
            existing.count += 1;
            existing.films.push(film.title);
          } else {
            colProducerMap.set(producer.slug, { producer, count: 1, films: [film.title] });
          }
        }

        for (const c of film.cast) {
          if (!c.actorSlug) continue;
          const actor = actorMap.get(c.actorSlug);
          if (!actor) continue;
          const existing = colActorMap.get(actor.slug);
          if (existing) {
            existing.count += 1;
            existing.films.push(film.title);
          } else {
            colActorMap.set(actor.slug, { actor, count: 1, films: [film.title] });
          }
        }
      }

      return {
        actors: Array.from(colActorMap.values()).sort((a, b) => b.count - a.count),
        producers: Array.from(colProducerMap.values()).sort((a, b) => b.count - a.count),
      };
    };

    const getAllGenres = () => {
      const genreSet = new Set<string>();
      for (const movie of movies) {
        for (const g of movie.genres) {
          genreSet.add(g);
        }
      }
      return Array.from(genreSet).sort();
    };

    const searchArchive = (query: string): ArchiveSearchResults => {
      const q = query.trim().toLowerCase();
      if (!q) {
        return {
          movies: movies.slice(0, 4),
          actors: actors.slice(0, 4),
          directors: directors.slice(0, 4),
          producers: producers.slice(0, 4),
        };
      }

      return {
        movies: movies.filter((m) => {
          const dirName = directorMap.get(m.directorSlug)?.name.toLowerCase() ?? '';
          return (
            m.title.toLowerCase().includes(q) ||
            m.teluguTitle.toLowerCase().includes(q) ||
            m.era.toLowerCase().includes(q) ||
            String(m.year).includes(q) ||
            dirName.includes(q) ||
            m.genres.some((g) => g.toLowerCase().includes(q)) ||
            m.musicDirector.toLowerCase().includes(q)
          );
        }),
        actors: actors.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.title.toLowerCase().includes(q) ||
            a.era.toLowerCase().includes(q)
        ),
        directors: directors.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.signatureStyle.some((s) => s.toLowerCase().includes(q))
        ),
        producers: producers.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.founder.toLowerCase().includes(q) ||
            p.headquarters.toLowerCase().includes(q)
        ),
      };
    };

    return {
      movies,
      actors,
      directors,
      producers,
      wikiEnrichedCount,
      getMovieBySlug,
      getActorBySlug,
      getDirectorBySlug,
      getProducerBySlug,
      getMoviesByDirector,
      getMoviesByProducer,
      getMoviesByActor,
      getMovieWithRelations,
      getDirectorCollaborators,
      getAllGenres,
      searchArchive,
    };
  }, [movies, actors, directors, producers, wikiEnrichedCount]);

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive(): ArchiveContextValue {
  const ctx = useContext(ArchiveContext);
  if (!ctx) {
    throw new Error('useArchive must be used inside ArchiveProvider');
  }
  return ctx;
}
