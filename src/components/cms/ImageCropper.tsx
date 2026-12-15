'use client';

import { useRef, useState } from 'react';
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MAX_OUTPUT_SIZE,
  MAX_ZOOM,
  MIN_ZOOM,
  clampOffset,
  cropRect,
  displayScale,
  type Offset,
  type Size,
} from '@/lib/cms/imageCrop';

/** Viewport edge, in CSS px. */
const VIEWPORT = 240;
const KEY_STEP = 10;

interface ImageCropperProps {
  src: string;
  /** Resolves when the crop has been handled (e.g. uploaded). */
  onConfirm: (crop: Blob) => Promise<void>;
  onCancel: () => void;
}

/** Export the square under the viewport as WebP, or PNG where unsupported. */
function exportCrop(
  img: HTMLImageElement,
  natural: Size,
  zoom: number,
  offset: Offset
): Promise<Blob> {
  const rect = cropRect(natural, VIEWPORT, zoom, offset);
  const out = Math.max(1, Math.round(Math.min(rect.size, MAX_OUTPUT_SIZE)));
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Cropping is not supported here'));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, rect.left, rect.top, rect.size, rect.size, 0, 0, out, out);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Crop failed'))),
      'image/webp',
      0.9
    );
  });
}

/**
 * Drag to reposition, slide (or use arrow keys and +/-) to zoom. The circle
 * shows how the photo appears on the site.
 */
export default function ImageCropper({
  src,
  onConfirm,
  onCancel,
}: ImageCropperProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pan = (dx: number, dy: number) => {
    if (!natural) return;
    setOffset(o =>
      clampOffset({ x: o.x + dx, y: o.y + dy }, natural, VIEWPORT, zoom)
    );
  };

  const changeZoom = (next: number) => {
    const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    setZoom(z);
    if (natural) {
      // Keep the same point under the viewport's center.
      setOffset(o =>
        clampOffset(
          { x: (o.x * z) / zoom, y: (o.y * z) / zoom },
          natural,
          VIEWPORT,
          z
        )
      );
    }
  };

  const confirm = async () => {
    if (!imgRef.current || !natural) return;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(await exportCrop(imgRef.current, natural, zoom, offset));
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === 'SecurityError'
          ? "This photo can't be cropped here. Upload it again instead."
          : err instanceof Error
            ? err.message
            : 'Crop failed'
      );
    } finally {
      setSaving(false);
    }
  };

  const scale = natural ? displayScale(natural, VIEWPORT, zoom) : 0;

  return (
    <div className="space-y-3">
      <div
        role="application"
        aria-label="Photo crop. Drag or use arrow keys to move, plus and minus to zoom."
        tabIndex={0}
        className="relative mx-auto cursor-grab touch-none select-none overflow-hidden rounded-md bg-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-navy-accent active:cursor-grabbing"
        style={{ width: VIEWPORT, height: VIEWPORT }}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          pan(e.clientX - drag.current.x, e.clientY - drag.current.y);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={e => {
          const moves: Record<string, [number, number]> = {
            ArrowLeft: [KEY_STEP, 0],
            ArrowRight: [-KEY_STEP, 0],
            ArrowUp: [0, KEY_STEP],
            ArrowDown: [0, -KEY_STEP],
          };
          if (moves[e.key]) {
            e.preventDefault();
            pan(...moves[e.key]);
          } else if (e.key === '+' || e.key === '=') {
            e.preventDefault();
            changeZoom(zoom + 0.1);
          } else if (e.key === '-') {
            e.preventDefault();
            changeZoom(zoom - 0.1);
          }
        }}
      >
        {/* A plain img: the crop is drawn from its pixels, which next/image would resize. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt=""
          crossOrigin="anonymous"
          draggable={false}
          onLoad={e =>
            setNatural({
              width: e.currentTarget.naturalWidth,
              height: e.currentTarget.naturalHeight,
            })
          }
          onError={() => setLoadFailed(true)}
          className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
          style={
            natural
              ? {
                  width: natural.width * scale,
                  height: natural.height * scale,
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }
              : { visibility: 'hidden' }
          }
        />
        {/* Darken outside the circle the site shows. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)' }}
        />
        {!natural && !loadFailed && (
          <Loader2 className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" />
        )}
      </div>

      {loadFailed ? (
        <p className="text-center text-sm text-red-600">
          Couldn&apos;t load this photo. Upload it again instead.
        </p>
      ) : (
        <label className="flex items-center gap-2 text-gray-500">
          <ZoomOut className="h-4 w-4 flex-shrink-0" aria-hidden />
          <span className="sr-only">Zoom</span>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            disabled={!natural}
            onChange={e => changeZoom(Number(e.target.value))}
            className="w-full accent-navy-accent"
          />
          <ZoomIn className="h-4 w-4 flex-shrink-0" aria-hidden />
        </label>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!natural || saving}
          onClick={() => void confirm()}
        >
          {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
          Use photo
        </Button>
      </div>
    </div>
  );
}
