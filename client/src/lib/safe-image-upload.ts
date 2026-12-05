/** Safe image upload helpers — block SVG/polyglot script tricks. */

export const SAFE_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export type SafeImageMimeType = (typeof SAFE_IMAGE_MIME_TYPES)[number];

export const MAX_SAFE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const MAGIC: Array<{ mime: SafeImageMimeType; bytes: number[] }> = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF….WEBP checked below
];

function extForMime(mime: SafeImageMimeType) {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'gif';
}

async function readHeaderBytes(file: File, length = 16): Promise<Uint8Array> {
  const buffer = await file.slice(0, length).arrayBuffer();
  return new Uint8Array(buffer);
}

function matchesMagic(header: Uint8Array, expected: number[]) {
  return expected.every((byte, index) => header[index] === byte);
}

/** Detect real image type from file bytes (not the browser-claimed MIME). */
export async function detectSafeImageMime(file: File): Promise<SafeImageMimeType | null> {
  const header = await readHeaderBytes(file, 16);

  for (const candidate of MAGIC) {
    if (!matchesMagic(header, candidate.bytes)) continue;
    if (candidate.mime === 'image/webp') {
      // RIFF....WEBP
      const webpTag = String.fromCharCode(
        header[8] ?? 0,
        header[9] ?? 0,
        header[10] ?? 0,
        header[11] ?? 0,
      );
      if (webpTag !== 'WEBP') continue;
    }
    return candidate.mime;
  }

  return null;
}

export async function assertSafeImageFile(file: File): Promise<{
  mime: SafeImageMimeType;
  extension: string;
}> {
  if (file.size <= 0) {
    throw new Error('Empty files are not allowed.');
  }
  if (file.size > MAX_SAFE_IMAGE_BYTES) {
    throw new Error('Image is too large. Use a file under 5 MB.');
  }

  const claimed = (file.type || '').toLowerCase();
  if (claimed === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
    throw new Error('SVG uploads are not allowed. Use JPG, PNG, WEBP, or GIF.');
  }
  if (claimed && !claimed.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG, PNG, WEBP, or GIF).');
  }
  if (claimed && !(SAFE_IMAGE_MIME_TYPES as readonly string[]).includes(claimed)) {
    throw new Error('Only JPG, PNG, WEBP, or GIF images are allowed.');
  }

  const detected = await detectSafeImageMime(file);
  if (!detected) {
    throw new Error('File content is not a valid image. SVG and renamed scripts are blocked.');
  }
  if (
    claimed &&
    claimed !== detected &&
    !(claimed === 'image/jpg' && detected === 'image/jpeg')
  ) {
    // Browser MIME lied vs bytes — reject polyglots / renamed scripts.
    throw new Error('File type does not match its contents. Upload a real JPG, PNG, WEBP, or GIF.');
  }

  return { mime: detected, extension: extForMime(detected) };
}

/** Build a storage path that never trusts the original filename. */
export function buildSafeImageObjectPath(folder: string, extension: string) {
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '') || 'uploads';
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${safeFolder}/${id}.${extension}`;
}
