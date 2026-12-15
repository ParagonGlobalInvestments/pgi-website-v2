'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import { Crop, Upload, X } from 'lucide-react';
import ImageCropper from '@/components/cms/ImageCropper';
import { originalBaseOf, originalUrlFor } from '@/lib/cms/imageCrop';

/** What a crop is made from; decides how its original is stored. */
type CropSource =
  /** A new upload. `src` is a blob URL of it. */
  | { kind: 'file'; file: File }
  /** A re-crop of an original already in storage. */
  | { kind: 'stored'; originalBase: string }
  /** A re-crop of a photo uploaded before cropping; it's its own original. */
  | { kind: 'legacy' };

/**
 * Upload lifecycle. With `crop`, a chosen file (or the current photo, via
 * "Adjust crop") is cropped before uploading. While uploading, a local blob
 * preview is shown; otherwise the preview is `value` (empty or the uploaded
 * URL). Only the latest upload may settle the state, so a superseded or
 * cleared upload is ignored.
 */
type UploadState =
  | { status: 'idle' }
  | { status: 'cropping'; src: string; source: CropSource }
  | { status: 'uploading'; localUrl: string };

const IDLE: UploadState = { status: 'idle' };

const CROPPABLE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** A photo that's been chosen but isn't in `value` yet. */
export type ImageUploadPending = 'cropping' | 'uploading' | null;

/** Why a form can't be saved yet, or null when the photo is settled. */
export function pendingImageMessage(
  pending: ImageUploadPending,
  label: string
): string | null {
  if (pending === 'cropping') {
    return `Click "Use photo" to finish the ${label.toLowerCase()}, or cancel the crop`;
  }
  if (pending === 'uploading') {
    return `Wait for the ${label.toLowerCase()} to finish uploading`;
  }
  return null;
}

interface CmsImageUploadProps {
  folder: string;
  value: string;
  onChange: (url: string) => void;
  onAutoSave?: (url: string) => void;
  onAutoClear?: () => void;
  shape?: 'circle' | 'contain';
  label: string;
  /** Crop to a square (shown as a circle) before uploading. */
  crop?: boolean;
  /**
   * Reports a chosen photo that isn't saved to `value` yet (crop not
   * confirmed, or still uploading), so the form can hold off saving.
   */
  onPendingChange?: (pending: ImageUploadPending) => void;
}

export default function CmsImageUpload({
  folder,
  value,
  onChange,
  onAutoSave,
  onAutoClear,
  shape = 'circle',
  label,
  crop = false,
  onPendingChange,
}: CmsImageUploadProps) {
  const [state, setState] = useState<UploadState>(IDLE);

  const pending: ImageUploadPending =
    state.status === 'idle' ? null : state.status;
  useEffect(() => {
    if (!onPendingChange) return;
    onPendingChange(pending);
    return () => onPendingChange(null);
  }, [pending, onPendingChange]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Id of the latest upload; bumping it orphans any upload still in flight.
  const latestUpload = useRef(0);

  // Release blob URLs (upload preview, file being cropped) once the state
  // moves on, or on unmount.
  const blobUrl =
    state.status === 'uploading'
      ? state.localUrl
      : state.status === 'cropping' && state.source.kind === 'file'
        ? state.src
        : null;
  useEffect(() => {
    if (!blobUrl) return;
    return () => URL.revokeObjectURL(blobUrl);
  }, [blobUrl]);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const allowedTypes = crop
      ? CROPPABLE_TYPES
      : [...CROPPABLE_TYPES, 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      toast.error(
        crop
          ? 'Invalid file type. Use PNG, JPEG, or WebP.'
          : 'Invalid file type. Use PNG, JPEG, WebP, or SVG.'
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5MB.');
      return;
    }

    if (crop) {
      setState({
        status: 'cropping',
        src: URL.createObjectURL(file),
        source: { kind: 'file', file },
      });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    await upload(formData, file);
  };

  const startAdjustCrop = () => {
    const originalBase = originalBaseOf(value);
    const originalUrl = originalUrlFor(value);
    setState(
      originalBase && originalUrl
        ? {
            status: 'cropping',
            src: originalUrl,
            source: { kind: 'stored', originalBase },
          }
        : { status: 'cropping', src: value, source: { kind: 'legacy' } }
    );
  };

  const confirmCrop = async (cropped: Blob) => {
    if (state.status !== 'cropping') return;
    const ext = cropped.type === 'image/webp' ? 'webp' : 'png';
    const formData = new FormData();
    formData.append(
      'file',
      new File([cropped], `crop.${ext}`, { type: cropped.type })
    );

    const { source } = state;
    if (source.kind === 'file') {
      formData.append('original', source.file);
    } else if (source.kind === 'stored') {
      formData.append('original_base', source.originalBase);
    } else {
      // Keep the uncropped photo as the original for later adjustments.
      const res = await fetch(state.src);
      if (!res.ok) throw new Error("Couldn't read the current photo");
      const original = await res.blob();
      formData.append(
        'original',
        new File([original], 'original', { type: original.type })
      );
    }

    await upload(formData, cropped);
  };

  const upload = async (formData: FormData, preview: Blob) => {
    const id = ++latestUpload.current;
    setState({ status: 'uploading', localUrl: URL.createObjectURL(preview) });

    try {
      const res = await fetch(`/api/admin/upload?folder=${folder}`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Upload failed');
      }

      const { url } = await res.json();
      if (id !== latestUpload.current) return;
      onChange(url);
      setState(IDLE);

      if (onAutoSave) {
        onAutoSave(url);
      } else {
        toast.success(`${label} uploaded — click Create to save`);
      }
    } catch (err: unknown) {
      if (id !== latestUpload.current) return;
      toast.error(err instanceof Error ? err.message : 'Upload failed');
      setState(IDLE);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (state.status === 'cropping') return;
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const clearImage = () => {
    latestUpload.current++;
    onChange('');
    setState(IDLE);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onAutoClear?.();
  };

  const isCircle = shape === 'circle';
  const previewUrl =
    state.status === 'uploading' ? state.localUrl : value || null;

  return (
    <div
      className={`relative border-2 border-dashed rounded-lg p-4 transition-colors ${
        state.status === 'uploading'
          ? 'border-blue-400 bg-blue-50'
          : 'border-gray-300 hover:border-gray-400'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {state.status === 'cropping' ? (
        <ImageCropper
          src={state.src}
          onConfirm={confirmCrop}
          onCancel={() => setState(IDLE)}
        />
      ) : previewUrl ? (
        <div className="relative flex items-center justify-center">
          <Image
            src={previewUrl}
            alt="Preview"
            width={isCircle ? 96 : 120}
            height={isCircle ? 96 : 120}
            className={
              isCircle
                ? 'object-cover rounded-full w-24 h-24'
                : 'object-contain max-h-24'
            }
          />
          <button
            type="button"
            onClick={clearImage}
            aria-label={`Remove ${label.toLowerCase()}`}
            className="absolute top-0 right-0 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
          >
            <X className="h-3 w-3" />
          </button>
          {crop && value && state.status === 'idle' && (
            <button
              type="button"
              onClick={startAdjustCrop}
              className="absolute bottom-0 right-0 inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs text-gray-700 shadow-sm hover:bg-white"
            >
              <Crop className="h-3 w-3" aria-hidden />
              Adjust crop
            </button>
          )}
        </div>
      ) : (
        <div className={isCircle ? 'text-center py-2' : 'text-center py-4'}>
          <Upload
            className={
              isCircle
                ? 'h-6 w-6 mx-auto text-gray-400 mb-1'
                : 'h-8 w-8 mx-auto text-gray-400 mb-2'
            }
          />
          <p className="text-sm text-gray-500">
            Drag & drop or{' '}
            <button
              type="button"
              className="text-blue-500 hover:underline"
              onClick={() => fileInputRef.current?.click()}
            >
              browse
            </button>
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {crop ? 'PNG, JPEG, WebP' : 'PNG, JPEG, WebP, SVG'} (max 5MB)
          </p>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept={
          crop
            ? CROPPABLE_TYPES.join(',')
            : 'image/png,image/jpeg,image/webp,image/svg+xml'
        }
        className="hidden"
        aria-label={`Upload ${label.toLowerCase()} image`}
        onChange={e => {
          const file = e.target.files?.[0];
          // Allow choosing the same file again, e.g. after cancelling a crop.
          e.target.value = '';
          if (file) handleFileUpload(file);
        }}
      />
    </div>
  );
}
