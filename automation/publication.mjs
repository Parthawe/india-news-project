export const publicationName = 'Unfiltered India News';

/** Use the current name in site-authored copy and leave stored evidence intact. */
export function publicationCopy(value) {
  return String(value ?? '').replace(/\boneIndian\.news\b|\bUnfiltered India(?: News)?\b|India News Project|\bINP\b|\bUIN\b/g, publicationName);
}
