import { environment } from '../../environments/environment';

/** Rewrite CDN avatar URLs through the same-origin Nest proxy. */
export function characterImageUrl(image: string | null | undefined): string {
  if (!image) return '';
  const { rickMortyAvatarCdnPrefix, avatarProxyBasePath } = environment;
  if (image.startsWith(rickMortyAvatarCdnPrefix)) {
    return `${avatarProxyBasePath}${image.slice(rickMortyAvatarCdnPrefix.length)}`;
  }
  return image;
}

export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function tokenizeQuery(query: string): string[] {
  return normalizeQuery(query).split(' ').filter(Boolean);
}

export function matchesSuggestion(input: string, queryText: string): boolean {
  const normalizedInput = normalizeQuery(input);
  if (!normalizedInput) return true;
  const normalizedQuery = normalizeQuery(queryText);
  if (normalizedQuery.startsWith(normalizedInput)) return true;
  const inputTokens = tokenizeQuery(input);
  const queryTokens = tokenizeQuery(queryText);
  return inputTokens.some((token) =>
    queryTokens.some((qt) => qt.startsWith(token)),
  );
}
