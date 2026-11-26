'use client';

import { useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '@/lib/api';
import { MediaFile } from '@/lib/types';
import { Upload, X, Check } from 'lucide-react';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentUrl?: string;
}

export default function MediaPickerModal({
  open,
  onClose,
  onSelect,
  currentUrl,
}: MediaPickerModalProps) {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const res = await api.getMedia();
      setFiles(res.files);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadFiles();
  }, [open]);

  if (!open) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadFile(file);
      await loadFiles();
      onSelect(res.url);
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stadium-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h3 className="font-bold text-white">Select or Upload Artwork</h3>
            <p className="text-xs text-slate-400">
              Choose from football seed images or upload your own JPG/PNG/WEBP
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload Image'}
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            </label>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-3">
          {loading ? (
            <div className="col-span-full py-12 text-center text-slate-400 text-sm">
              Loading media gallery...
            </div>
          ) : (
            files.map((file) => {
              const selected = currentUrl === file.url;
              return (
                <button
                  key={file.url}
                  onClick={() => {
                    onSelect(file.url);
                    onClose();
                  }}
                  className={`group relative rounded-xl overflow-hidden border text-left transition ${
                    selected
                      ? 'border-emerald-400 ring-2 ring-emerald-500/40'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <img
                    src={resolveAssetUrl(file.url)}
                    alt={file.name}
                    className="w-full h-32 object-cover bg-slate-950"
                  />
                  {selected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div className="p-2 bg-slate-900/95">
                    <div className="text-[11px] font-medium text-slate-200 truncate">{file.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {file.isSeed ? 'Seed Asset' : 'Uploaded'}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
