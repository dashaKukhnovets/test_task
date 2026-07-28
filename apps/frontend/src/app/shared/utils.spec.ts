import { matchesSuggestion, normalizeQuery, tokenizeQuery, characterImageUrl } from './utils';

describe('Past query utils', () => {
  it('should normalize query strings', () => {
    expect(normalizeQuery('  Rick   Sanchez  ')).toBe('rick sanchez');
  });

  it('should tokenize queries', () => {
    expect(tokenizeQuery('Rick Sanchez')).toEqual(['rick', 'sanchez']);
  });

  it('should match prefix on full query', () => {
    expect(matchesSuggestion('ric', 'Rick Sanchez')).toBe(true);
  });

  it('should match token prefix', () => {
    expect(matchesSuggestion('san', 'Rick Sanchez')).toBe(true);
  });

  it('should not match unrelated input', () => {
    expect(matchesSuggestion('morty', 'Rick Sanchez')).toBe(false);
  });
});

describe('characterImageUrl', () => {
  it('should rewrite Rick and Morty CDN avatars to the local proxy', () => {
    expect(
      characterImageUrl('https://rickandmortyapi.com/api/character/avatar/1.jpeg'),
    ).toBe('/media/rm-avatar/1.jpeg');
  });

  it('should leave other URLs unchanged', () => {
    expect(characterImageUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
  });

  it('should handle empty values', () => {
    expect(characterImageUrl('')).toBe('');
    expect(characterImageUrl(null)).toBe('');
  });
});
