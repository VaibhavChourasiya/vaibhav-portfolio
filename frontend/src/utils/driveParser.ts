export interface ParsedDriveResult {
  fileId: string;
  originalUrl: string;
  downloadUrl: string;
  previewUrl: string;
}

const ALLOWED_DRIVE_HOSTS = new Set(['drive.google.com', 'docs.google.com']);
const FILE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,128}$/;

export function parseGoogleDriveUrl(rawUrl: string): ParsedDriveResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Please paste a Google Drive share URL.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL format. Expected https://drive.google.com/file/d/<FILE_ID>/view');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Google Drive link must start with https://');
  }

  if (!ALLOWED_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('Link must be hosted on drive.google.com or docs.google.com.');
  }

  let fileId: string | null = null;
  const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    fileId = match[1];
  } else {
    const queryId = parsed.searchParams.get('id');
    if (queryId) fileId = queryId.trim();
  }

  if (!fileId || !FILE_ID_PATTERN.test(fileId)) {
    throw new Error('Could not find a valid Google Drive File ID in this link.');
  }

  return {
    fileId,
    originalUrl: trimmed,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
  };
}

/**
 * Validates dynamic external URLs before binding to href/src to block javascript: and data: URIs.
 */
export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
