/** The username in a linkedin.com/in/<username> profile URL, or null. */
export function linkedInUsername(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const match = url.match(/linkedin\.com\/in\/([^/?#]+)/i);
  return match ? match[1] : null;
}

/**
 * Their LinkedIn profile photo, via the unavatar.io proxy. Shown when no
 * headshot has been uploaded, on the public Officers page and in the CMS.
 */
export function linkedInPhotoUrl(
  url: string | null | undefined
): string | null {
  const username = linkedInUsername(url);
  return username ? `https://unavatar.io/linkedin/${username}` : null;
}
