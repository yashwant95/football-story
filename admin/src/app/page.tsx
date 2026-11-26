'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, resolveAssetUrl } from '@/lib/api';
import { Story } from '@/lib/types';
import MediaPickerModal from '@/components/MediaPickerModal';
import {
  Plus,
  BookOpen,
  Layers,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  ArrowRight,
  Sparkles,
  Trophy,
  Image as ImageIcon,
} from 'lucide-react';

export default function StoriesHubPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [creating, setCreating] = useState(false);
  const [reseeding, setReseeding] = useState(false);

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    synopsis: '',
    genre: 'Football Drama',
    coverImage: '/uploads/seed/cover_wembley.jpg',
    bannerImage: '/uploads/seed/bg_stadium_night.jpg',
    defaultName: 'Alex Hunter',
    defaultJerseyNumber: 9,
    clubName: 'Northbridge United',
    position: 'Striker (ST)',
    isPublished: true,
    isFeatured: true,
  });

  const loadStories = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getStories();
      setStories(res.stories);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} — Make sure Node.js backend is running on port 5000.`
          : 'Failed to load stories'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setCreating(true);
    try {
      await api.createStory({
        title: form.title,
        subtitle: form.subtitle,
        synopsis: form.synopsis,
        genre: form.genre,
        tags: ['Football', 'Interactive'],
        coverImage: form.coverImage,
        bannerImage: form.bannerImage,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        protagonistConfig: {
          allowCustomName: true,
          defaultName: form.defaultName,
          defaultJerseyNumber: Number(form.defaultJerseyNumber) || 9,
          clubName: form.clubName,
          position: form.position,
        },
      });
      setShowCreate(false);
      setForm((f) => ({ ...f, title: '', subtitle: '', synopsis: '' }));
      await loadStories();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create story');
    } finally {
      setCreating(false);
    }
  };

  const togglePublish = async (story: Story) => {
    await api.updateStory(story._id, { isPublished: !story.isPublished });
    await loadStories();
  };

  const handleDelete = async (story: Story) => {
    if (!confirm(`Delete "${story.title}" and all its chapters/scenes?`)) return;
    await api.deleteStory(story._id);
    await loadStories();
  };

  const handleReseed = async () => {
    if (!confirm('Reset & re-seed the demo football stories?')) return;
    setReseeding(true);
    try {
      await api.reseedStories(true);
      await loadStories();
    } finally {
      setReseeding(false);
    }
  };

  const totalChapters = stories.reduce((sum, s) => sum + (s.chapterCount || 0), 0);
  const publishedCount = stories.filter((s) => s.isPublished).length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-emerald-400" />
            Football Stories Studio
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create interactive football seasons, manage characters, and build branching chapters that sync live to Flutter.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReseed}
            disabled={reseeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            <RefreshCw className={`w-4 h-4 ${reseeding ? 'animate-spin' : ''}`} />
            {reseeding ? 'Seeding...' : 'Reset Demo Seed'}
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition"
          >
            <Plus className="w-4 h-4" />
            New Football Story
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-stadium-900 border border-slate-800 p-5">
          <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" /> Total Stories
          </div>
          <div className="text-3xl font-bold text-white mt-2">{stories.length}</div>
        </div>
        <div className="rounded-2xl bg-stadium-900 border border-slate-800 p-5">
          <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> Published Live in App
          </div>
          <div className="text-3xl font-bold text-emerald-400 mt-2">{publishedCount}</div>
        </div>
        <div className="rounded-2xl bg-stadium-900 border border-slate-800 p-5">
          <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" /> Total Chapters
          </div>
          <div className="text-3xl font-bold text-white mt-2">{totalChapters}</div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Stories Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading stories from MongoDB...</div>
      ) : stories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 p-12 text-center">
          <p className="text-slate-300 font-medium mb-2">No stories found yet.</p>
          <p className="text-sm text-slate-500 mb-5">
            Create your first football story or click Reset Demo Seed to load FIFA-style sample seasons.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stories.map((story) => (
            <div
              key={story._id}
              className="rounded-2xl bg-stadium-900 border border-slate-800 overflow-hidden flex flex-col hover:border-slate-700 transition group"
            >
              <div className="relative h-56 bg-slate-950 overflow-hidden">
                {story.coverImage ? (
                  <img
                    src={resolveAssetUrl(story.coverImage)}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600">
                    No Cover
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-stadium-900 via-stadium-900/20 to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md ${
                      story.isPublished
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {story.isPublished ? 'Published' : 'Draft'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/50 text-slate-200 border border-white/10">
                    {story.genre}
                  </span>
                </div>
                <div className="absolute bottom-3 left-4 right-4">
                  <h2 className="font-bold text-lg text-white leading-tight">{story.title}</h2>
                  <p className="text-xs text-slate-300 line-clamp-1 mt-0.5">{story.subtitle}</p>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {story.synopsis || 'Interactive football career story.'}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                  <span>{story.chapterCount || 0} Chapters</span>
                  <span>{story.protagonistConfig?.clubName || 'Club'}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/story?id=${story._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                  >
                    Open Studio <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => togglePublish(story)}
                    title={story.isPublished ? 'Unpublish' : 'Publish'}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  >
                    {story.isPublished ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(story)}
                    title="Delete Story"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Story Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-stadium-900 border border-slate-700 rounded-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New Football Story</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Story Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Champions Glory: The Golden Boot"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Genre</label>
                  <select
                    value={form.genre}
                    onChange={(e) => setForm({ ...form, genre: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-emerald-500 outline-none"
                  >
                    <option>Football Drama</option>
                    <option>Transfer Saga</option>
                    <option>World Cup Journey</option>
                    <option>Academy Rise</option>
                    <option>Manager Career</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Default Club</label>
                  <input
                    value={form.clubName}
                    onChange={(e) => setForm({ ...form, clubName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Subtitle / Tagline</label>
                <input
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="One season to go from benchwarmer to European legend."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Synopsis</label>
                <textarea
                  rows={3}
                  value={form.synopsis}
                  onChange={(e) => setForm({ ...form, synopsis: e.target.value })}
                  placeholder="Describe the stakes, rivals, and championship journey..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Protagonist Name</label>
                  <input
                    value={form.defaultName}
                    onChange={(e) => setForm({ ...form, defaultName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Jersey #</label>
                  <input
                    type="number"
                    value={form.defaultJerseyNumber}
                    onChange={(e) => setForm({ ...form, defaultJerseyNumber: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cover Image</label>
                <div className="flex items-center gap-3">
                  <img
                    src={resolveAssetUrl(form.coverImage)}
                    alt="Cover preview"
                    className="w-14 h-20 object-cover rounded-lg border border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMediaPicker(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                  >
                    <ImageIcon className="w-4 h-4 text-emerald-400" /> Choose / Upload Cover
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 pt-1">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                />
                Publish immediately to Mobile App
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                {creating ? 'Creating...' : 'Create & Open Studio'}
              </button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal
        open={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        currentUrl={form.coverImage}
        onSelect={(url) => setForm({ ...form, coverImage: url })}
      />
    </div>
  );
}
