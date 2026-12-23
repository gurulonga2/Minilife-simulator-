import React, { useEffect, useState } from 'react';
import {
  File as FileIcon,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  FolderOpen,
  X,
  Download,
} from 'lucide-react';
import {
  OPEN_FILE_VIEWER_EVENT,
  clearActiveViewedFile,
  formatFileSize,
  getActiveViewedFileId,
  getFileKindLabel,
  getSessionFile,
  type FileAttachmentMeta,
  type SessionSharedFile,
} from '../lib/filesSession';

interface FilesAppProps {
  onClose?: () => void;
}

export const FilesApp: React.FC<FilesAppProps> = ({ onClose }) => {
  const [viewedFile, setViewedFile] = useState<SessionSharedFile | null>(() => {
    const activeId = getActiveViewedFileId();
    return activeId ? getSessionFile(activeId) : null;
  });

  useEffect(() => {
    const syncActive = () => {
      const activeId = getActiveViewedFileId();
      setViewedFile(activeId ? getSessionFile(activeId) : null);
    };
    const handleOpen = (e: Event) => {
      const ce = e as CustomEvent<{ meta?: FileAttachmentMeta }>;
      const id = ce.detail?.meta?.fileId ?? getActiveViewedFileId();
      setViewedFile(id ? getSessionFile(id) : null);
    };
    syncActive();
    window.addEventListener(OPEN_FILE_VIEWER_EVENT, handleOpen);
    return () => {
      window.removeEventListener(OPEN_FILE_VIEWER_EVENT, handleOpen);
      clearActiveViewedFile();
    };
  }, []);

  const handleDismissFile = () => {
    clearActiveViewedFile();
    setViewedFile(null);
  };

  if (!viewedFile) {
    return (
      <div
        id="files_app_empty"
        className="flex flex-col h-full bg-[#F2F2F7] text-zinc-900 font-sans overflow-hidden"
      >
        <div className="pt-12 pb-3 px-4 bg-white border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center shadow-xs">
              <FolderOpen className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-black tracking-tight text-zinc-900">Files</h1>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Viewer
          </span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
          <div className="w-20 h-20 rounded-3xl bg-white border border-zinc-200 shadow-xs flex items-center justify-center mb-4">
            <FolderOpen className="w-10 h-10 text-sky-500/70" />
          </div>
          <h2 className="text-base font-extrabold text-zinc-900">No files to view</h2>
          <p className="text-xs text-zinc-500 mt-2 leading-relaxed max-w-[260px]">
            Files are not saved permanently in this app. Tap a sent file attachment in Mail,
            WhatsApp, Meta Business Suite, or Messenger to view it here.
          </p>
        </div>
      </div>
    );
  }

  const kind = getFileKindLabel(viewedFile.mimeType, viewedFile.name);
  const KindIcon =
    kind === 'image'
      ? FileImage
      : kind === 'video'
        ? FileVideo
        : kind === 'audio'
          ? FileAudio
          : kind === 'text' || kind === 'pdf'
            ? FileText
            : FileIcon;

  return (
    <div
      id="files_app_viewer"
      className="flex flex-col h-full bg-[#0B0D12] text-white font-sans overflow-hidden"
    >
      {/* Header */}
      <div className="pt-12 pb-3 px-4 bg-zinc-950/95 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
            <KindIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-left">
            <p className="text-xs font-extrabold text-white truncate">{viewedFile.name}</p>
            <p className="text-[10px] text-zinc-400 truncate">
              {formatFileSize(viewedFile.sizeBytes)} · {viewedFile.mimeType || 'File'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={viewedFile.objectUrl}
            download={viewedFile.name}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
            title="Download file"
          >
            <Download className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => {
              handleDismissFile();
              onClose?.();
            }}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
            title="Close file viewer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* File Content Preview */}
      <div className="flex-1 min-h-0 overflow-auto p-3 flex flex-col items-center justify-center bg-[#0B0D12]">
        {kind === 'image' ? (
          <img
            src={viewedFile.objectUrl}
            alt={viewedFile.name}
            className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
          />
        ) : kind === 'video' ? (
          <video
            src={viewedFile.objectUrl}
            controls
            playsInline
            className="max-w-full max-h-full rounded-xl shadow-2xl bg-black"
          />
        ) : kind === 'audio' ? (
          <div className="w-full max-w-[320px] p-6 rounded-3xl bg-zinc-900 border border-white/10 flex flex-col items-center gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <FileAudio className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold text-white break-all">{viewedFile.name}</p>
            <audio src={viewedFile.objectUrl} controls className="w-full" />
          </div>
        ) : kind === 'pdf' ? (
          <iframe
            src={viewedFile.objectUrl}
            title={viewedFile.name}
            className="w-full h-full rounded-xl bg-white border border-white/10"
          />
        ) : kind === 'text' && viewedFile.textPreview !== undefined ? (
          <div className="w-full h-full overflow-auto rounded-xl bg-zinc-950 border border-white/10 p-4 text-left">
            <pre className="text-[11px] leading-relaxed text-zinc-200 font-mono whitespace-pre-wrap break-words">
              {viewedFile.textPreview}
            </pre>
          </div>
        ) : (
          <div className="w-full max-w-[300px] p-6 rounded-3xl bg-zinc-900 border border-white/10 flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
              <FileIcon className="w-8 h-8" />
            </div>
            <p className="text-sm font-extrabold text-white break-all">{viewedFile.name}</p>
            <p className="text-[11px] text-zinc-400">
              {formatFileSize(viewedFile.sizeBytes)} · {viewedFile.mimeType || 'Document'}
            </p>
            <a
              href={viewedFile.objectUrl}
              download={viewedFile.name}
              className="mt-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Open / Download
            </a>
          </div>
        )}
      </div>

      {/* Temporary session notice footer */}
      <div className="px-4 py-2.5 bg-zinc-950/90 border-t border-white/10 text-center shrink-0">
        <p className="text-[10px] text-zinc-400">
          Temporary view only · File is not saved on device storage
        </p>
      </div>
    </div>
  );
};
