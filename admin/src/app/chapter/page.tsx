'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import {
  BackgroundAsset,
  Chapter,
  Character,
  ChoiceOption,
  OutfitOption,
  SceneNode,
  SceneNodeType,
  Story,
} from '@/lib/types';
import MobilePreview from '@/components/MobilePreview';
import MediaPickerModal from '@/components/MediaPickerModal';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  GitBranch,
  MessageSquare,
  AlignLeft,
  Shirt,
  Flag,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

const NODE_TYPE_META: Record<SceneNodeType, { label: string; color: string }> = {
  narration: { label: 'Narration', color: 'text-sky-400 bg-sky-500/15 border-sky-500/30' },
  dialogue: { label: 'Dialogue', color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' },
  choice: { label: 'Choice Branch', color: 'text-amber-400 bg-amber-500/15 border-amber-500/30' },
  outfit_select: { label: 'Outfit / Kit', color: 'text-pink-400 bg-pink-500/15 border-pink-500/30' },
  branch_check: { label: 'Condition Gate', color: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30' },
  chapter_end: { label: 'Chapter End', color: 'text-rose-400 bg-rose-500/15 border-rose-500/30' },
};

function ChapterBuilderContent() {
  const searchParams = useSearchParams();
  const storyId = searchParams.get('storyId') || '';
  const chapterId = searchParams.get('chapterId') || '';

  const [story, setStory] = useState<Story | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [nodes, setNodes] = useState<SceneNode[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [backgrounds, setBackgrounds] = useState<BackgroundAsset[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  const load = async (selectKey?: string) => {
    if (!chapterId) return;
    const res = await api.getChapterPlay(chapterId);
    setStory(res.story);
    setChapter(res.chapter);
    setNodes(res.nodes);
    setCharacters(res.characters);
    setBackgrounds(res.backgrounds);
    if (selectKey) {
      const found = res.nodes.find((n) => n.nodeKey === selectKey);
      if (found) setSelectedId(found._id);
    } else if (!selectedId && res.nodes.length > 0) {
      setSelectedId(res.nodes[0]._id);
    }
  };

  useEffect(() => {
    if (chapterId) load();
  }, [chapterId]);

  const selectedNode = nodes.find((n) => n._id === selectedId) || null;

  const updateSelectedLocal = (patch: Partial<SceneNode>) => {
    if (!selectedNode) return;
    setNodes((prev) => prev.map((n) => (n._id === selectedNode._id ? { ...n, ...patch } : n)));
  };

  const handleSaveNode = async () => {
    if (!selectedNode) return;
    setSaving(true);
    try {
      await api.updateNode(selectedNode._id, selectedNode);
      await load(selectedNode.nodeKey);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNode = async (type: SceneNodeType) => {
    const nextOrder = nodes.length + 1;
    const nodeKey = `n_${Date.now().toString().slice(-5)}`;
    const defaultBg = backgrounds[0];
    const payload: Partial<SceneNode> = {
      nodeKey,
      order: nextOrder,
      type,
      backgroundId: defaultBg?._id || null,
      backgroundUrl: defaultBg?.imageUrl || '',
      text:
        type === 'choice'
          ? 'What is your move?'
          : type === 'outfit_select'
          ? 'Pick your matchday gear!'
          : type === 'chapter_end'
          ? ''
          : 'New football scene beat...',
      choices:
        type === 'choice'
          ? [
              {
                choiceId: `ch_${Date.now()}_1`,
                label: 'Take the shot yourself',
                badge: '🔥 BOLD',
                isPremium: false,
                diamondCost: 0,
                nextNodeKey: '',
                statEffects: { form: 10 },
                setFlags: [],
              },
              {
                choiceId: `ch_${Date.now()}_2`,
                label: 'Top-corner finesse curler (VIP)',
                badge: '💎 CLUTCH',
                isPremium: true,
                diamondCost: 15,
                nextNodeKey: '',
                statEffects: { form: 20, fanSupport: 15 },
                setFlags: [],
              },
            ]
          : [],
      outfits:
        type === 'outfit_select'
          ? [
              {
                outfitId: `kit_${Date.now()}_1`,
                name: 'Standard Match Kit',
                description: 'Reliable club kit.',
                imageUrl: characters[0]?.avatarUrl || '',
                isPremium: false,
                diamondCost: 0,
                statEffects: { morale: 5 },
                setFlags: [],
                nextNodeKey: '',
              },
            ]
          : [],
      branchRule: {
        flag: '',
        statKey: 'coachTrust',
        minValue: 60,
        trueNextNodeKey: '',
        falseNextNodeKey: '',
      },
      chapterEndConfig: {
        headline: 'Full Time!',
        summaryText: 'Chapter completed! More drama awaits in the next episode.',
        bonusDiamonds: 5,
      },
    };

    const res = await api.createNode(chapterId, payload);
    // Auto-link previous selected node if it had no nextNodeKey
    if (selectedNode && !selectedNode.nextNodeKey && selectedNode.type !== 'choice') {
      await api.updateNode(selectedNode._id, { nextNodeKey: res.node.nodeKey });
    }
    await load(res.node.nodeKey);
  };

  const handleDeleteNode = async (node: SceneNode) => {
    if (!confirm(`Delete node "${node.nodeKey}"?`)) return;
    await api.deleteNode(node._id);
    setSelectedId('');
    await load();
  };

  const renderNodeIcon = (type: SceneNodeType) => {
    switch (type) {
      case 'narration':
        return <AlignLeft className="w-3.5 h-3.5" />;
      case 'dialogue':
        return <MessageSquare className="w-3.5 h-3.5" />;
      case 'choice':
        return <HelpCircle className="w-3.5 h-3.5" />;
      case 'outfit_select':
        return <Shirt className="w-3.5 h-3.5" />;
      case 'branch_check':
        return <GitBranch className="w-3.5 h-3.5" />;
      case 'chapter_end':
        return <Flag className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-stadium-900 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/story?id=${storyId}`}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="text-xs text-emerald-400 font-semibold">{story?.title}</div>
            <h1 className="text-lg font-bold text-white">
              Chapter {chapter?.chapterNumber}: {chapter?.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Add Beat:</span>
          {(Object.keys(NODE_TYPE_META) as SceneNodeType[]).map((t) => (
            <button
              key={t}
              onClick={() => handleAddNode(t)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white transition"
            >
              <Plus className="w-3 h-3 text-emerald-400" />
              {NODE_TYPE_META[t].label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Scene Flow List */}
        <div className="xl:col-span-3 rounded-2xl bg-stadium-900 border border-slate-800 p-3 space-y-2 max-h-[78vh] overflow-y-auto">
          <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Scene Graph ({nodes.length})</span>
            <span className="text-[10px] text-emerald-400">Start: {chapter?.startNodeKey || '—'}</span>
          </div>

          {nodes.map((n, index) => {
            const meta = NODE_TYPE_META[n.type];
            const active = n._id === selectedNode?._id;
            const isStart = chapter?.startNodeKey === n.nodeKey;
            return (
              <div
                key={n._id}
                onClick={() => setSelectedId(n._id)}
                className={`cursor-pointer rounded-xl p-3 border transition space-y-1.5 ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/50'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${meta.color}`}
                  >
                    {renderNodeIcon(n.type)}
                    {index + 1}. {meta.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {isStart && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-300 font-semibold">
                        START
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNode(n);
                      }}
                      className="p-1 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-300 line-clamp-2">
                  {n.text || n.chapterEndConfig?.headline || n.nodeKey}
                </div>
                <div className="text-[10px] text-slate-500 flex items-center justify-between">
                  <span className="font-mono">{n.nodeKey}</span>
                  {n.nextNodeKey && <span>→ {n.nextNodeKey}</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* MIDDLE: Node Inspector */}
        <div className="xl:col-span-5 rounded-2xl bg-stadium-900 border border-slate-800 p-5 space-y-4">
          {!selectedNode ? (
            <div className="py-20 text-center text-sm text-slate-400">
              Select a node from the left or click an &ldquo;Add Beat&rdquo; button above.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-xs font-mono text-emerald-400">{selectedNode.nodeKey}</span>
                  <h2 className="font-bold text-white text-base">Edit Scene Beat</h2>
                </div>
                <div className="flex items-center gap-2">
                  {chapter?.startNodeKey !== selectedNode.nodeKey && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateChapter(chapterId, { startNodeKey: selectedNode.nodeKey });
                        await load(selectedNode.nodeKey);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
                    >
                      Set as Start
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveNode}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Node'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Beat Type</label>
                  <select
                    value={selectedNode.type}
                    onChange={(e) =>
                      updateSelectedLocal({ type: e.target.value as SceneNodeType })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="narration">Narration</option>
                    <option value="dialogue">Dialogue</option>
                    <option value="choice">Choice Branch</option>
                    <option value="outfit_select">Outfit / Kit Select</option>
                    <option value="branch_check">Condition Gate</option>
                    <option value="chapter_end">Chapter End</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Scene Effect</label>
                  <select
                    value={selectedNode.effect}
                    onChange={(e) =>
                      updateSelectedLocal({ effect: e.target.value as SceneNode['effect'] })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="none">None</option>
                    <option value="fade">Smooth Fade</option>
                    <option value="flash_goal">Goal Flash!</option>
                    <option value="shake">Impact Shake</option>
                    <option value="whistle">Referee Whistle</option>
                    <option value="crowd_roar">Crowd Roar</option>
                  </select>
                </div>
              </div>

              {/* Background Selector */}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Background Location</label>
                <div className="flex gap-2">
                  <select
                    value={selectedNode.backgroundId || ''}
                    onChange={(e) => {
                      const bg = backgrounds.find((b) => b._id === e.target.value);
                      updateSelectedLocal({
                        backgroundId: e.target.value || null,
                        backgroundUrl: bg?.imageUrl || selectedNode.backgroundUrl,
                      });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="">-- Custom / Keep URL --</option>
                    {backgrounds.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setMediaOpen(true)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-white"
                  >
                    Pick Image
                  </button>
                </div>
              </div>

              {/* Character & Position */}
              {selectedNode.type !== 'chapter_end' && selectedNode.type !== 'branch_check' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Speaker Character</label>
                    <select
                      value={selectedNode.speakerCharacterId || ''}
                      onChange={(e) =>
                        updateSelectedLocal({ speakerCharacterId: e.target.value || null })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    >
                      <option value="">None (Narrator)</option>
                      {characters.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} ({c.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Character Position</label>
                    <select
                      value={selectedNode.characterPosition}
                      onChange={(e) =>
                        updateSelectedLocal({
                          characterPosition: e.target.value as SceneNode['characterPosition'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    >
                      <option value="center">Center</option>
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                      <option value="none">Hidden</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Dialogue / Narration Text */}
              {selectedNode.type !== 'chapter_end' && selectedNode.type !== 'branch_check' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-400">Dialogue / Scene Text</label>
                    <div className="flex gap-1">
                      {['{{playerName}}', '{{jerseyNumber}}', '{{clubName}}'].map((tok) => (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => updateSelectedLocal({ text: `${selectedNode.text} ${tok}` })}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 hover:bg-slate-700"
                        >
                          +{tok}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={selectedNode.text}
                    onChange={(e) => updateSelectedLocal({ text: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              )}

              {/* Next Node Link (for linear beats) */}
              {(selectedNode.type === 'narration' || selectedNode.type === 'dialogue') && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Next Scene Node</label>
                  <select
                    value={selectedNode.nextNodeKey}
                    onChange={(e) => updateSelectedLocal({ nextNodeKey: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    <option value="">-- End / Select Next Node --</option>
                    {nodes
                      .filter((n) => n._id !== selectedNode._id)
                      .map((n) => (
                        <option key={n._id} value={n.nodeKey}>
                          {n.nodeKey} — {n.type}: {(n.text || n.chapterEndConfig?.headline || '').slice(0, 40)}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Choices Editor */}
              {selectedNode.type === 'choice' && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Interactive Choices
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next: ChoiceOption = {
                          choiceId: `ch_${Date.now()}`,
                          label: 'New choice option',
                          badge: '⚽ PLAY',
                          isPremium: false,
                          diamondCost: 0,
                          nextNodeKey: '',
                          statEffects: { form: 5 },
                          setFlags: [],
                        };
                        updateSelectedLocal({ choices: [...(selectedNode.choices || []), next] });
                      }}
                      className="text-xs px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
                    >
                      + Add Choice
                    </button>
                  </div>

                  {(selectedNode.choices || []).map((ch, idx) => (
                    <div
                      key={ch.choiceId || idx}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={ch.label}
                          onChange={(e) => {
                            const updated = [...selectedNode.choices];
                            updated[idx] = { ...ch, label: e.target.value };
                            updateSelectedLocal({ choices: updated });
                          }}
                          placeholder="Choice button text"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = selectedNode.choices.filter((_, i) => i !== idx);
                            updateSelectedLocal({ choices: updated });
                          }}
                          className="text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <input
                          value={ch.badge}
                          onChange={(e) => {
                            const updated = [...selectedNode.choices];
                            updated[idx] = { ...ch, badge: e.target.value };
                            updateSelectedLocal({ choices: updated });
                          }}
                          placeholder="Badge (💎 VIP)"
                          className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        />
                        <label className="flex items-center gap-1.5 text-slate-300 px-2">
                          <input
                            type="checkbox"
                            checked={ch.isPremium}
                            onChange={(e) => {
                              const updated = [...selectedNode.choices];
                              updated[idx] = {
                                ...ch,
                                isPremium: e.target.checked,
                                diamondCost: e.target.checked ? ch.diamondCost || 15 : 0,
                              };
                              updateSelectedLocal({ choices: updated });
                            }}
                          />
                          💎 Premium
                        </label>
                        {ch.isPremium && (
                          <input
                            type="number"
                            value={ch.diamondCost}
                            onChange={(e) => {
                              const updated = [...selectedNode.choices];
                              updated[idx] = { ...ch, diamondCost: Number(e.target.value) };
                              updateSelectedLocal({ choices: updated });
                            }}
                            placeholder="Diamonds"
                            className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-sky-300"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Branches To Node:</label>
                        <select
                          value={ch.nextNodeKey}
                          onChange={(e) => {
                            const updated = [...selectedNode.choices];
                            updated[idx] = { ...ch, nextNodeKey: e.target.value };
                            updateSelectedLocal({ choices: updated });
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        >
                          <option value="">-- Select Target Node --</option>
                          {nodes
                            .filter((n) => n._id !== selectedNode._id)
                            .map((n) => (
                              <option key={n._id} value={n.nodeKey}>
                                {n.nodeKey} — {(n.text || n.type).slice(0, 35)}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Outfit Select Editor */}
              {selectedNode.type === 'outfit_select' && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-pink-300">Matchday Outfits / Kits</span>
                    <button
                      type="button"
                      onClick={() => {
                        const o: OutfitOption = {
                          outfitId: `kit_${Date.now()}`,
                          name: 'New Matchday Kit',
                          description: 'Boosts player confidence.',
                          imageUrl: characters[0]?.avatarUrl || '',
                          isPremium: false,
                          diamondCost: 0,
                          statEffects: { morale: 10 },
                          setFlags: [],
                          nextNodeKey: '',
                        };
                        updateSelectedLocal({ outfits: [...(selectedNode.outfits || []), o] });
                      }}
                      className="text-xs px-2.5 py-1 rounded-lg bg-pink-600/20 text-pink-300 border border-pink-500/30"
                    >
                      + Add Kit
                    </button>
                  </div>
                  {(selectedNode.outfits || []).map((o, idx) => (
                    <div key={o.outfitId || idx} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                      <input
                        value={o.name}
                        onChange={(e) => {
                          const updated = [...selectedNode.outfits];
                          updated[idx] = { ...o, name: e.target.value };
                          updateSelectedLocal({ outfits: updated });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <label className="flex items-center gap-1.5 text-slate-300">
                          <input
                            type="checkbox"
                            checked={o.isPremium}
                            onChange={(e) => {
                              const updated = [...selectedNode.outfits];
                              updated[idx] = {
                                ...o,
                                isPremium: e.target.checked,
                                diamondCost: e.target.checked ? o.diamondCost || 15 : 0,
                              };
                              updateSelectedLocal({ outfits: updated });
                            }}
                          />
                          💎 Premium Kit
                        </label>
                        <select
                          value={o.nextNodeKey}
                          onChange={(e) => {
                            const updated = [...selectedNode.outfits];
                            updated[idx] = { ...o, nextNodeKey: e.target.value };
                            updateSelectedLocal({ outfits: updated });
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        >
                          <option value="">Next Node...</option>
                          {nodes
                            .filter((n) => n._id !== selectedNode._id)
                            .map((n) => (
                              <option key={n._id} value={n.nodeKey}>
                                {n.nodeKey}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Branch Check Editor */}
              {selectedNode.type === 'branch_check' && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Stat Key</label>
                      <input
                        value={selectedNode.branchRule?.statKey || ''}
                        onChange={(e) =>
                          updateSelectedLocal({
                            branchRule: { ...selectedNode.branchRule, statKey: e.target.value },
                          })
                        }
                        placeholder="coachTrust"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Min Value</label>
                      <input
                        type="number"
                        value={selectedNode.branchRule?.minValue ?? 50}
                        onChange={(e) =>
                          updateSelectedLocal({
                            branchRule: {
                              ...selectedNode.branchRule,
                              minValue: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-emerald-400 mb-1">If TRUE →</label>
                      <select
                        value={selectedNode.branchRule?.trueNextNodeKey || ''}
                        onChange={(e) =>
                          updateSelectedLocal({
                            branchRule: { ...selectedNode.branchRule, trueNextNodeKey: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Select Node</option>
                        {nodes.map((n) => (
                          <option key={n._id} value={n.nodeKey}>
                            {n.nodeKey}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-rose-400 mb-1">If FALSE →</label>
                      <select
                        value={selectedNode.branchRule?.falseNextNodeKey || ''}
                        onChange={(e) =>
                          updateSelectedLocal({
                            branchRule: {
                              ...selectedNode.branchRule,
                              falseNextNodeKey: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Select Node</option>
                        {nodes.map((n) => (
                          <option key={n._id} value={n.nodeKey}>
                            {n.nodeKey}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Chapter End Editor */}
              {selectedNode.type === 'chapter_end' && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Full-Time Headline</label>
                    <input
                      value={selectedNode.chapterEndConfig?.headline || ''}
                      onChange={(e) =>
                        updateSelectedLocal({
                          chapterEndConfig: {
                            ...selectedNode.chapterEndConfig,
                            headline: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Recap Summary</label>
                    <textarea
                      rows={2}
                      value={selectedNode.chapterEndConfig?.summaryText || ''}
                      onChange={(e) =>
                        updateSelectedLocal({
                          chapterEndConfig: {
                            ...selectedNode.chapterEndConfig,
                            summaryText: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* RIGHT: Live Mobile Simulator */}
        <div className="xl:col-span-4 flex flex-col items-center space-y-2 sticky top-6">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Live Mobile Phone Preview
          </div>
          <MobilePreview
            story={story}
            node={selectedNode}
            characters={characters}
            backgrounds={backgrounds}
            onJumpToNodeKey={(key) => {
              const target = nodes.find((n) => n.nodeKey === key);
              if (target) setSelectedId(target._id);
            }}
          />
        </div>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        currentUrl={selectedNode?.backgroundUrl}
        onSelect={(url) => updateSelectedLocal({ backgroundUrl: url, backgroundId: null })}
      />
    </div>
  );
}

export default function ChapterBuilderPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Loading Chapter Builder...</div>}>
      <ChapterBuilderContent />
    </Suspense>
  );
}
