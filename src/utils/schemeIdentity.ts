import type { Scheme } from '../types';

const STOP_WORDS = new Set([
  'a',
  'an',
  'abhiyan',
  'and',
  'for',
  'of',
  'program',
  'programme',
  'scheme',
  'the',
  'yojana',
]);

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function tokens(value: string): string[] {
  const expanded = value
    .toLowerCase()
    .replace(/\bpm\b/g, 'pradhan mantri')
    .replace(/\bjay\b/g, 'jan arogya yojana');
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of expanded.split(/[^a-z0-9]+/)) {
    let token = part;
    if (token.length > 4 && token.endsWith('s')) token = token.slice(0, -1);
    if (!token || STOP_WORDS.has(token) || seen.has(token)) continue;
    seen.add(token);
    result.push(token);
  }
  return result;
}

function signature(value: string): string {
  return tokens(value).join(' ');
}

function sameCompact(idOrSlug: string, scheme: Scheme): boolean {
  const folded = compact(idOrSlug);
  if (!folded) return false;
  return [scheme.id, scheme.slug, scheme.name, scheme.sourceId ?? ''].some(
    (value) => value && compact(value) === folded,
  );
}

/**
 * Find a catalogue scheme from a recommendation slug, scheme code, display name, or numeric id.
 * Returns null only when no single catalogue row matches.
 */
export function findSchemeByIdentity(schemes: Scheme[], idOrSlug: string): Scheme | null {
  const key = idOrSlug.trim().toLowerCase();
  if (!key) return null;

  const direct = schemes.find(
    (scheme) =>
      scheme.slug.toLowerCase() === key ||
      scheme.id.toLowerCase() === key ||
      (scheme.sourceId ?? '').toLowerCase() === key,
  );
  if (direct) return direct;

  const compactHits = schemes.filter((scheme) => sameCompact(idOrSlug, scheme));
  if (compactHits.length === 1) return compactHits[0];

  const wanted = signature(idOrSlug);
  if (wanted) {
    const signatureHits = schemes.filter((scheme) =>
      [scheme.id, scheme.slug, scheme.name].some((value) => signature(value) === wanted),
    );
    if (signatureHits.length === 1) return signatureHits[0];
  }

  const queryTokens = new Set(tokens(idOrSlug));
  const subsetHits = schemes.filter((scheme) => {
    const nameTokens = tokens(scheme.name);
    return nameTokens.length >= 2 && nameTokens.every((token) => queryTokens.has(token));
  });
  return subsetHits.length === 1 ? subsetHits[0] : null;
}
