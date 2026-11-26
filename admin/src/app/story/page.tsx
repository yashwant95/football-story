'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, resolveAssetUrl } from '@/lib/api';
import { BackgroundAsset, Chapter, Character, Story } from '@/lib/types';
import MediaPickerModal from '@/components/MediaPickerModal';
import {
  ArrowLeft,
  Save,
  Plus,
  Users,
  Image as ImageIcon,
  Layers,
  Settings,
  Trash2,
  Play,
  Ticket,
  Diamond,
} from 'lucide-react';

function StoryStudioContent() {
  const searchParams = useSearchParams();
  const storyId = searchParams.get('id') || '';

  const [story, setStory] = useState<Story | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [backgrounds, setBackgrounds] = useState<BackgroundAsset[]>([]);
  const [tab, setTab] = useState<'chapters' | 'characters' | 'backgrounds' | 'settings'>('chapters');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modals / forms
  const [mediaTarget, setMediaTarget] = useState<null | ((url: string) => void)>(null);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterSummary, setNewChapterSummary] = useState('');
  const [newChapterTicketCost, setNewChapterTicketCost] = useState(1);

  const [charForm, setCharForm] = useState({
    name: '',
    role: 'Teammate',
    club: '',
    bio: '',
    avatarUrl: '/uploads/seed/char_alex.jpg',
    accentColor: '#10B981',
  });

  const [bgForm, setBgForm] = useState({
    name: '',
    category: 'stadium',
    imageUrl: '/uploads/seed/bg_stadium_night.jpg',
  });

  const load = async () => {
    if (!storyId) return;
    setLoading(true);
    try {
      const res = await api.getStory(storyId);
      setStory(res.story);
      setChapters(res.chapters);
      setCharacters(res.characters);
      setBackgrounds(res.backgrounds);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (storyId) load();
  }, [storyId]);

  if (loading || !story) {
    return <div className="p-8 text-slate-400">Loading Story Studio...</div>;
  }

  const saveStorySettings = async () => {
    setSaving(true);
    try {
      await api.updateStory(story._id, story);
      alert('Story settings saved!');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    await api.createChapter(story._id, {
      title: newChapterTitle,
      summary: newChapterSummary,
      ticketCost: Number(newChapterTicketCost),
      rewardDiamonds: 15,
      thumbnailUrl: story.coverImage,
      isPublished: true,
    });
    setNewChapterTitle('');
    setNewChapterSummary('');
    await load();
  };

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charForm.name.trim()) return;
    await api.createCharacter({
      ...charForm,
      storyId: story._id,
      expressions: { neutral: charForm.avatarUrl },
    });
    setCharForm({
      name: '',
      role: 'Teammate',
      club: '',
      bio: '',
      avatarUrl: '/uploads/seed/char_alex.jpg',
      accentColor: '#10B981',
    });
    await load();
  };

  const handleCreateBackground = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bgForm.name.trim()) return;
    await api.createBackground({
      ...bgForm,
      storyId: story._id,
    });
    setBgForm({
      name: '',
      category: 'stadium',
      imageUrl: '/uploads/seed/bg_stadium_night.jpg',
    });
    await load();
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl bg-stadium-900 border border-slate-800 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl lg:text-2xl font-bold text-white">{story.title}</h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  story.isPublished
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {story.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{story.subtitle}</p>
          </div>
        </div>

        <button
          onClick={async () => {
            await api.updateStory(story._id, { isPublished: !story.isPublished });
            await load();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            story.isPublished
              ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              : 'bg-emerald-600 text-white hover:bg-emerald-500'
          }`}
        >
          {story.isPublished ? 'Switch to Draft' : 'Publish to App'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { key: 'chapters', label: `Chapters (${chapters.length})`, icon: Layers },
          { key: 'characters', label: `Characters (${characters.length})`, icon: Users },
          { key: 'backgrounds', label: `Backgrounds (${backgrounds.length})`, icon: ImageIcon },
          { key: 'settings', label: 'Story Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                active
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-stadium-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* CHAPTERS TAB */}
      {tab === 'chapters' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {chapters.map((ch) => (
              <div
                key={ch._id}
                className="rounded-2xl bg-stadium-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4 hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400">
                    #{ch.chapterNumber}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">{ch.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-1">{ch.summary}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Ticket className="w-3 h-3" /> {ch.ticketCost === 0 ? 'FREE' : `${ch.ticketCost} Ticket`}
                      </span>
                      <span className="flex items-center gap-1 text-sky-300">
                        <Diamond className="w-3 h-3" /> +{ch.rewardDiamonds} Reward
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/chapter?storyId=${story._id}&chapterId=${ch._id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    <Play className="w-3.5 h-3.5" /> Edit Scenes & Choices
                  </Link>
                  <button
                    onClick={async () => {
                      if (!confirm(`Delete Chapter ${ch.chapterNumber}?`)) return;
                      await api.deleteChapter(ch._id);
                      await load();
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateChapter}
            className="rounded-2xl bg-stadium-900 border border-slate-800 p-5 space-y-4 h-fit"
          >
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" /> Add New Chapter
            </h3>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Chapter Title *</label>
              <input
                required
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="e.g., Champions League Final"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Summary</label>
              <textarea
                rows={2}
                value={newChapterSummary}
                onChange={(e) => setNewChapterSummary(e.target.value)}
                placeholder="One-line teaser shown in chapter list..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Ticket Cost (0 = Free)</label>
              <input
                type="number"
                min={0}
                value={newChapterTicketCost}
                onChange={(e) => setNewChapterTicketCost(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              Create Chapter
            </button>
          </form>
        </div>
      )}

      {/* CHARACTERS TAB */}
      {tab === 'characters' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {characters.map((c) => (
              <div
                key={c._id}
                className="rounded-2xl bg-stadium-900 border border-slate-800 p-4 flex items-center gap-4"
              >
                <img
                  src={resolveAssetUrl(c.avatarUrl)}
                  alt={c.name}
                  className="w-16 h-20 rounded-xl object-cover bg-slate-950 border border-slate-700"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white text-sm truncate">{c.name}</div>
                  <div className="text-xs text-emerald-400 font-medium">
                    {c.role} {c.club ? `• ${c.club}` : ''}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{c.bio}</p>
                </div>
                <button
                  onClick={async () => {
                    await api.deleteCharacter(c._id);
                    await load();
                  }}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCharacter}
            className="rounded-2xl bg-stadium-900 border border-slate-800 p-5 space-y-3 h-fit"
          >
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" /> Add Cast Character
            </h3>
            <input
              required
              value={charForm.name}
              onChange={(e) => setCharForm({ ...charForm, name: e.target.value })}
              placeholder="Character Name"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={charForm.role}
                onChange={(e) => setCharForm({ ...charForm, role: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option>Protagonist</option>
                <option>Manager</option>
                <option>Rival</option>
                <option>Captain</option>
                <option>Agent</option>
                <option>Teammate</option>
                <option>Journalist</option>
              </select>
              <input
                value={charForm.club}
                onChange={(e) => setCharForm({ ...charForm, club: e.target.value })}
                placeholder="Club"
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <textarea
              rows={2}
              value={charForm.bio}
              onChange={(e) => setCharForm({ ...charForm, bio: e.target.value })}
              placeholder="Short bio..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <div className="flex items-center gap-3">
              <img
                src={resolveAssetUrl(charForm.avatarUrl)}
                alt="Portrait"
                className="w-12 h-14 rounded-lg object-cover border border-slate-700"
              />
              <button
                type="button"
                onClick={() =>
                  setMediaTarget(() => (url: string) => setCharForm((f) => ({ ...f, avatarUrl: url })))
                }
                className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-white"
              >
                Choose Portrait
              </button>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              Add Character
            </button>
          </form>
        </div>
      )}

      {/* BACKGROUNDS TAB */}
      {tab === 'backgrounds' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {backgrounds.map((bg) => (
              <div
                key={bg._id}
                className="rounded-2xl bg-stadium-900 border border-slate-800 overflow-hidden"
              >
                <img
                  src={resolveAssetUrl(bg.imageUrl)}
                  alt={bg.name}
                  className="w-full h-40 object-cover"
                />
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-xs text-white">{bg.name}</div>
                    <div className="text-[11px] text-slate-400">{bg.category}</div>
                  </div>
                  <button
                    onClick={async () => {
                      await api.deleteBackground(bg._id);
                      await load();
                    }}
                    className="p-1.5 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateBackground}
            className="rounded-2xl bg-stadium-900 border border-slate-800 p-5 space-y-3 h-fit"
          >
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" /> Add Background Scene
            </h3>
            <input
              required
              value={bgForm.name}
              onChange={(e) => setBgForm({ ...bgForm, name: e.target.value })}
              placeholder="e.g., Champions Tunnel"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <select
              value={bgForm.category}
              onChange={(e) => setBgForm({ ...bgForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="stadium">Stadium</option>
              <option value="locker_room">Locker Room</option>
              <option value="press">Press Room</option>
              <option value="tunnel">Tunnel</option>
              <option value="office">Boardroom / Agent Office</option>
            </select>
            <div className="flex items-center gap-3">
              <img
                src={resolveAssetUrl(bgForm.imageUrl)}
                alt="BG"
                className="w-16 h-12 rounded-lg object-cover border border-slate-700"
              />
              <button
                type="button"
                onClick={() =>
                  setMediaTarget(() => (url: string) => setBgForm((f) => ({ ...f, imageUrl: url })))
                }
                className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-white"
              >
                Choose / Upload BG
              </button>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              Save Background
            </button>
          </form>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <div className="rounded-2xl bg-stadium-900 border border-slate-800 p-6 max-w-2xl space-y-4">
          <h3 className="font-bold text-white">Story & Protagonist Configuration</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Title</label>
              <input
                value={story.title}
                onChange={(e) => setStory({ ...story, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Genre</label>
              <input
                value={story.genre}
                onChange={(e) => setStory({ ...story, genre: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Default Protagonist Name</label>
              <input
                value={story.protagonistConfig?.defaultName || ''}
                onChange={(e) =>
                  setStory({
                    ...story,
                    protagonistConfig: { ...story.protagonistConfig, defaultName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Default Club Name</label>
              <input
                value={story.protagonistConfig?.clubName || ''}
                onChange={(e) =>
                  setStory({
                    ...story,
                    protagonistConfig: { ...story.protagonistConfig, clubName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Synopsis</label>
            <textarea
              rows={3}
              value={story.synopsis}
              onChange={(e) => setStory({ ...story, synopsis: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
          </div>

          <div className="flex items-center gap-4">
            <img
              src={resolveAssetUrl(story.coverImage)}
              alt="Cover"
              className="w-16 h-24 object-cover rounded-xl border border-slate-700"
            />
            <button
              type="button"
              onClick={() =>
                setMediaTarget(() => (url: string) => setStory({ ...story, coverImage: url }))
              }
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-white"
            >
              Change Cover Image
            </button>
          </div>

          <button
            onClick={saveStorySettings}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          mediaTarget?.(url);
        }}
      />
    </div>
  );
}

export default function StoryStudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Loading Story Studio...</div>}>
      <StoryStudioContent />
    </Suspense>
  );
}
