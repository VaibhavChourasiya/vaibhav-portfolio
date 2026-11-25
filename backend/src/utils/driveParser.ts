export interface ParsedDriveLinks {
  fileId: string;
  originalUrl: string;
  downloadUrl: string;
  previewUrl: string;
}

const ALLOWED_DRIVE_HOSTS = new Set(['drive.google.com', 'docs.google.com']);
const FILE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,128}$/;

/**
 * Extracts a Google Drive File ID from standard Drive share links and builds
 * direct download and iframe preview URLs.
 *
 * Supported formats:
 * - https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing
 * - https://drive.google.com/file/d/<FILE_ID>/preview
 * - https://drive.google.com/open?id=<FILE_ID>
 * - https://drive.google.com/uc?export=download&id=<FILE_ID>
 */
export function parseGoogleDriveLink(rawUrl: string): ParsedDriveLinks {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Google Drive URL is required.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL format. Please provide a valid Google Drive share link.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Google Drive URL must use HTTPS.');
  }

  if (!ALLOWED_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('URL must point to drive.google.com or docs.google.com.');
  }

  let fileId: string | null = null;

  const filePathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch && filePathMatch[1]) {
    fileId = filePathMatch[1];
  } else {
    const queryId = parsed.searchParams.get('id');
    if (queryId) {
      fileId = queryId.trim();
    }
  }

  if (!fileId || !FILE_ID_PATTERN.test(fileId)) {
    throw new Error(
      'Could not extract a valid Google Drive File ID. Expected format: https://drive.google.com/file/d/<FILE_ID>/view'
    );
  }

  return {
    fileId,
    originalUrl: trimmed,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
  };
}

export function sanitizeExternalUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Only HTTP(S) URLs are permitted.');
    }
    return parsed.toString();
  } catch {
    throw new Error(`Invalid URL supplied: ${trimmed}`);
  }
}
