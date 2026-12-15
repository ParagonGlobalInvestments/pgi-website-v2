import {
  clampOffset,
  cropRect,
  originalBaseOf,
  originalUrlFor,
} from './imageCrop';

const landscape = { width: 2000, height: 1000 };
const VIEWPORT = 200;

describe('cropRect', () => {
  it('takes the centered square of the short side at zoom 1', () => {
    expect(cropRect(landscape, VIEWPORT, 1, { x: 0, y: 0 })).toEqual({
      left: 500,
      top: 0,
      size: 1000,
    });
  });

  it('shrinks the square when zoomed in', () => {
    expect(cropRect(landscape, VIEWPORT, 2, { x: 0, y: 0 })).toEqual({
      left: 750,
      top: 250,
      size: 500,
    });
  });

  it('moves the opposite way to the pan', () => {
    // Dragging the image right shows more of its left side.
    const rect = cropRect(landscape, VIEWPORT, 1, { x: 50, y: 0 });
    expect(rect.left).toBe(250);
  });

  it('never leaves the image', () => {
    const rect = cropRect(landscape, VIEWPORT, 1, { x: 10_000, y: -10_000 });
    expect(rect).toEqual({ left: 0, top: 0, size: 1000 });
  });
});

describe('clampOffset', () => {
  it('allows no vertical pan when the short side just fills the viewport', () => {
    expect(clampOffset({ x: 30, y: 30 }, landscape, VIEWPORT, 1)).toEqual({
      x: 30,
      y: 0,
    });
  });
});

describe('original photo names', () => {
  const dir =
    'https://x.supabase.co/storage/v1/object/public/cms-assets/headshots/';

  it('maps a crop to its original', () => {
    const url = `${dir}1734200000000-ab12cd-cz9y8x.webp`;
    expect(originalBaseOf(url)).toBe('1734200000000-ab12cd');
    expect(originalUrlFor(url)).toBe(`${dir}originals/1734200000000-ab12cd`);
  });

  it('has no original for photos uploaded before cropping', () => {
    const url = `${dir}1734200000000-ab12cd.jpg`;
    expect(originalBaseOf(url)).toBeNull();
    expect(originalUrlFor(url)).toBeNull();
  });
});
