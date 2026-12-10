export const publicationName = 'oneIndian.news';

/** Use the current name in site-authored copy and leave stored evidence intact. */
export function publicationCopy(value) {
  return String(value ?? '').replace(/Unfiltered India(?: News)?|India News Project|\bINP\b|\bUIN\b/g, publicationName);
}
