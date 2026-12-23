// Ephemeral in-memory file registry for real file uploads on iPhone 18 Pro & Samsung Z Fold 8.
// Files are intentionally NEVER saved to localStorage or IndexedDB.

export interface SessionSharedFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  objectUrl: string;
  textPreview?: string;
  sourceApp: 'mail' | 'whatsapp' | 'meta' | 'messenger' | string;
  uploadedAt: number;
}

export interface FileAttachmentMeta {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

const sessionFilesMap = new Map<string, SessionSharedFile>();
let activeViewedFileId: string | null = null;

export const OPEN_FILE_VIEWER_EVENT = 'ios_open_file_viewer';

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isTextLikeFile(mimeType: string, fileName: string): boolean {
  const mime = (mimeType || '').toLowerCase();
  const ext = (fileName || '').toLowerCase();
  return (
    mime.startsWith('text/') ||
    mime.includes('json') ||
    mime.includes('xml') ||
    mime.includes('csv') ||
    mime.includes('javascript') ||
    /\.(txt|md|csv|json|xml|html|css|js|ts|tsx|jsx|log|yml|yaml|ini|env)$/.test(ext)
  );
}

export async function registerSessionFile(
  file: File,
  sourceApp: SessionSharedFile['sourceApp']
): Promise<{ record: SessionSharedFile; meta: FileAttachmentMeta }> {
  const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const objectUrl = URL.createObjectURL(file);
  let textPreview: string | undefined;

  if (isTextLikeFile(file.type, file.name) && file.size <= 512 * 1024) {
    try {
      const txt = await file.text();
      textPreview = txt.slice(0, 12000);
    } catch {
      textPreview = undefined;
    }
  }

  const record: SessionSharedFile = {
    id,
    name: file.name || 'Untitled file',
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size || 0,
    objectUrl,
    textPreview,
    sourceApp,
    uploadedAt: Date.now(),
  };

  sessionFilesMap.set(id, record);

  return {
    record,
    meta: {
      fileId: record.id,
      name: record.name,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
    },
  };
}

export function getSessionFile(id: string | null | undefined): SessionSharedFile | null {
  if (!id) return null;
  return sessionFilesMap.get(id) ?? null;
}

export function getActiveViewedFileId(): string | null {
  return activeViewedFileId;
}

export function clearActiveViewedFile(): void {
  activeViewedFileId = null;
}

export function openFileInFilesApp(meta: FileAttachmentMeta): void {
  activeViewedFileId = meta.fileId;
  window.dispatchEvent(
    new CustomEvent<{ meta: FileAttachmentMeta }>(OPEN_FILE_VIEWER_EVENT, {
      detail: { meta },
    })
  );
}

export function getFileKindLabel(mimeType: string, name: string): 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'other' {
  const m = (mimeType || '').toLowerCase();
  const n = (name || '').toLowerCase();
  if (m.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|heic)$/.test(n)) return 'image';
  if (m.startsWith('video/') || /\.(mp4|mov|webm|m4v|avi|mkv)$/.test(n)) return 'video';
  if (m.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/.test(n)) return 'audio';
  if (m === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
  if (isTextLikeFile(mimeType, name)) return 'text';
  return 'other';
}
