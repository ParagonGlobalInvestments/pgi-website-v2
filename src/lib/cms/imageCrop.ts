/**
 * Square photo cropping for CMS uploads (officer headshots).
 *
 * The browser crops; the server stores two files per photo so the crop can be
 * adjusted later without re-uploading:
 *
 *   <folder>/originals/<base>        the uncropped upload (no extension)
 *   <folder>/<base>-c<id>.<ext>      a crop of it; this URL is what's saved
 *
 * `<base>` is `<timestamp>-<random>`. Each re-crop of the same original gets a
 * new `-c<id>` file, so cached copies of an old crop are never served for a
 * new one. Photos uploaded before cropping existed have no original; their
 * own file is uncropped, so it serves as the original.
 */

export interface Size {
  width: number;
  height: number;
}

/** Pan offset of the image's center from the viewport's center, in CSS px. */
export interface Offset {
  x: number;
  y: number;
}

/** A square region of the image, in its natural pixels. */
export interface CropRect {
  left: number;
  top: number;
  size: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** Longest side of a saved crop, in px. Smaller crops aren't upscaled. */
export const MAX_OUTPUT_SIZE = 800;

/** CSS px per natural px, so that at zoom 1 the image just covers the viewport. */
export function displayScale(
  natural: Size,
  viewport: number,
  zoom: number
): number {
  return (viewport / Math.min(natural.width, natural.height)) * zoom;
}

/** Keep the image covering the whole viewport. */
export function clampOffset(
  offset: Offset,
  natural: Size,
  viewport: number,
  zoom: number
): Offset {
  const scale = displayScale(natural, viewport, zoom);
  const maxX = Math.max(0, (natural.width * scale - viewport) / 2);
  const maxY = Math.max(0, (natural.height * scale - viewport) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

/** The part of the image inside the viewport. */
export function cropRect(
  natural: Size,
  viewport: number,
  zoom: number,
  offset: Offset
): CropRect {
  const scale = displayScale(natural, viewport, zoom);
  const { x, y } = clampOffset(offset, natural, viewport, zoom);
  const size = viewport / scale;
  return {
    left: natural.width / 2 - x / scale - size / 2,
    top: natural.height / 2 - y / scale - size / 2,
    size,
  };
}

// ---------------------------------------------------------------------------
// Storage names
// ---------------------------------------------------------------------------

/** `<timestamp>-<random>`: the shared stem of an original and its crops. */
export const ORIGINAL_BASE_RE = /^\d{10,16}-[a-z0-9]{1,12}$/;
const CROPPED_NAME_RE =
  /^(\d{10,16}-[a-z0-9]{1,12})-c[a-z0-9]{1,12}\.[a-z0-9]+$/;

function splitUrl(url: string): { dir: string; name: string } | null {
  const slash = url.lastIndexOf('/');
  if (slash < 0) return null;
  return { dir: url.slice(0, slash + 1), name: url.slice(slash + 1) };
}

/** The `<base>` of a cropped photo's URL, or null if it isn't one. */
export function originalBaseOf(url: string): string | null {
  const parts = splitUrl(url);
  return parts ? (CROPPED_NAME_RE.exec(parts.name)?.[1] ?? null) : null;
}

/** URL of the uncropped photo a crop was made from, or null if none exists. */
export function originalUrlFor(url: string): string | null {
  const parts = splitUrl(url);
  const base = originalBaseOf(url);
  return parts && base ? `${parts.dir}originals/${base}` : null;
}
