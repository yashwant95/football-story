'use client';

import { useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '@/lib/api';
import { MediaFile } from '@/lib/types';
import { Upload, Copy, Check, Image as ImageIcon } from 'lucide-react';

export default function MediaLibraryPage() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState('');

  const load = async () => {
    const res = await api.getMedia();
    setFiles(res.files);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await api.uploadFile(file);
      await load();
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(''), 1800);
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ImageIcon className="w-6 h-6 text-emerald-400" />
            Media Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload stadium backgrounds, character portraits, and book covers stored on your Node.js server.
          </p>
        </div>

        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition">
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload New Image'}
          <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {files.map((file) => (
          <div
            key={file.url}
            className="rounded-2xl bg-stadium-900 border border-slate-800 overflow-hidden flex flex-col"
          >
            <img
              src={resolveAssetUrl(file.url)}
              alt={file.name}
              className="w-full h-44 object-cover bg-slate-950"
            />
            <div className="p-3 space-y-2">
              <div className="text-xs font-semibold text-white truncate">{file.name}</div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  {file.isSeed ? 'Seed Asset' : 'Uploaded'}
                </span>
                <button
                  onClick={() => copyUrl(file.url)}
                  className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300"
                >
                  {copiedUrl === file.url ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedUrl === file.url ? 'Copied' : 'Copy Path'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
