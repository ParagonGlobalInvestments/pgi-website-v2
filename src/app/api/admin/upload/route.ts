import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';
import { ORIGINAL_BASE_RE } from '@/lib/cms/imageCrop';

export const dynamic = 'force-dynamic';

// Max file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed MIME types
const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];

/**
 * Upload an image to Supabase Storage (cms-assets bucket).
 *
 * POST /api/admin/upload
 * Body: FormData with 'file' field
 * Optional query param: ?folder=sponsors (subfolder in bucket)
 *
 * Cropped photos (see `src/lib/cms/imageCrop.ts`) also send one of:
 * - 'original': the uncropped file, stored at <folder>/originals/<base>
 * - 'original_base': the <base> of an original already stored (a re-crop)
 * and the crop is stored as <folder>/<base>-c<id>.<ext>.
 *
 * Returns: { url: string } - public URL of uploaded file
 */

function validateFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`;
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`;
  }
  return null;
}

function randomId() {
  return Math.random().toString(36).substring(2, 8);
}
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileError = validateFile(file);
    if (fileError) {
      return NextResponse.json({ error: fileError }, { status: 400 });
    }

    const original = formData.get('original');
    const originalBaseInput = formData.get('original_base');
    if (original !== null && !(original instanceof File)) {
      return NextResponse.json({ error: 'Invalid original' }, { status: 400 });
    }
    if (original) {
      const originalError = validateFile(original);
      if (originalError) {
        return NextResponse.json({ error: originalError }, { status: 400 });
      }
    }
    if (
      originalBaseInput !== null &&
      (typeof originalBaseInput !== 'string' ||
        !ORIGINAL_BASE_RE.test(originalBaseInput))
    ) {
      return NextResponse.json(
        { error: 'Invalid original_base' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const base = originalBaseInput ?? `${Date.now()}-${randomId()}`;
    const isCrop = Boolean(original) || originalBaseInput !== null;
    const fileName = isCrop
      ? `${base}-c${randomId()}.${ext}`
      : `${base}.${ext}`;

    // Get optional folder from query params
    const folder = req.nextUrl.searchParams.get('folder') || '';
    const dir = folder ? `${folder}/` : '';
    const filePath = `${dir}${fileName}`;

    const supabase = requireSupabaseAdminClient();

    if (original) {
      const { error: originalUploadError } = await supabase.storage
        .from('cms-assets')
        .upload(`${dir}originals/${base}`, original, {
          contentType: original.type,
          upsert: false,
        });
      if (originalUploadError) {
        console.error('Storage upload error:', originalUploadError);
        return NextResponse.json(
          { error: originalUploadError.message },
          { status: 500 }
        );
      }
    }

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('cms-assets')
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error('Storage upload error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('cms-assets')
      .getPublicUrl(data.path);

    return NextResponse.json({
      url: urlData.publicUrl,
      path: data.path,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to upload file';
    console.error('Upload error:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
