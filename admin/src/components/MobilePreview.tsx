'use client';

import { resolveAssetUrl } from '@/lib/api';
import { BackgroundAsset, Character, SceneNode, Story } from '@/lib/types';
import { Diamond, Sparkles, Shirt, GitBranch, Flag } from 'lucide-react';

interface MobilePreviewProps {
  story?: Story | null;
  node?: SceneNode | null;
  characters: Character[];
  backgrounds: BackgroundAsset[];
  onJumpToNodeKey?: (nodeKey: string) => void;
}

export default function MobilePreview({
  story,
  node,
  characters,
  backgrounds,
  onJumpToNodeKey,
}: MobilePreviewProps) {
  if (!node) {
    return (
      <div className="w-[300px] h-[590px] rounded-[2.5rem] border-[6px] border-slate-800 bg-slate-950 flex items-center justify-center p-6 text-center text-xs text-slate-500">
        Select a Scene Node to preview how it renders on mobile.
      </div>
    );
  }

  const bgObj = backgrounds.find((b) => b._id === node.backgroundId);
  const bgUrl = resolveAssetUrl(node.backgroundUrl || bgObj?.imageUrl || story?.bannerImage);
  const speaker = characters.find((c) => c._id === node.speakerCharacterId);

  const playerName = story?.protagonistConfig?.defaultName || 'Alex Hunter';
  const jersey = story?.protagonistConfig?.defaultJerseyNumber ?? 9;
  const club = story?.protagonistConfig?.clubName || 'Northbridge United';

  const interpolate = (txt?: string) =>
    (txt || '')
      .replaceAll('{{playerName}}', playerName)
      .replaceAll('{{jerseyNumber}}', String(jersey))
      .replaceAll('{{clubName}}', club);

  const speakerLabel =
    node.speakerNameOverride || (speaker ? speaker.name : node.type === 'narration' ? 'Narrator' : '');

  return (
    <div className="w-[300px] h-[590px] rounded-[2.5rem] border-[6px] border-slate-800 bg-slate-950 relative overflow-hidden shadow-2xl select-none flex flex-col justify-between">
      {/* Background */}
      {bgUrl ? (
        <img src={bgUrl} alt="Scene BG" className="absolute inset-0 w-full h-full object-cover opacity-85" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900 to-slate-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/60" />

      {/* Top HUD */}
      <div className="relative z-10 px-4 pt-4 flex items-center justify-between">
        <div className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-emerald-300">
          #{jersey} {playerName}
        </div>
        <div className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-bold text-amber-300 flex items-center gap-1">
          <Diamond className="w-3 h-3 text-sky-400" /> 60
        </div>
      </div>

      {/* Character Portrait */}
      {speaker && node.characterPosition !== 'none' && (
        <div
          className={`relative z-10 flex px-4 mt-2 ${
            node.characterPosition === 'left'
              ? 'justify-start'
              : node.characterPosition === 'right'
              ? 'justify-end'
              : 'justify-center'
          }`}
        >
          <div className="w-40 h-52 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-900">
            <img
              src={resolveAssetUrl(speaker.avatarUrl)}
              alt={speaker.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Bottom Interactive Overlay */}
      <div className="relative z-10 p-3.5 space-y-2 mt-auto">
        {node.type === 'choice' && (
          <div className="space-y-1.5 mb-1">
            {(node.choices || []).map((ch, idx) => (
              <button
                key={ch.choiceId || idx}
                type="button"
                onClick={() => ch.nextNodeKey && onJumpToNodeKey?.(ch.nextNodeKey)}
                className={`w-full text-left px-3 py-2 rounded-xl border text-[11px] font-semibold transition ${
                  ch.isPremium
                    ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/20 border-amber-400/60 text-amber-100'
                    : 'bg-slate-900/90 border-slate-600/70 text-white hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span>{ch.label}</span>
                  {ch.isPremium && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px]">
                      💎 {ch.diamondCost}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {node.type === 'outfit_select' && (
          <div className="space-y-1.5 mb-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
              <Shirt className="w-3 h-3" /> Select Matchday Look
            </div>
            {(node.outfits || []).map((o, idx) => (
              <button
                key={o.outfitId || idx}
                type="button"
                onClick={() => o.nextNodeKey && onJumpToNodeKey?.(o.nextNodeKey)}
                className="w-full text-left px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-600 text-[11px] text-white"
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{o.name}</span>
                  {o.isPremium && <span className="text-sky-300">💎 {o.diamondCost}</span>}
                </div>
              </button>
            ))}
          </div>
        )}

        {node.type === 'branch_check' ? (
          <div className="rounded-2xl bg-indigo-950/90 border border-indigo-400/40 p-3 text-xs text-indigo-100 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-indigo-300">
              <GitBranch className="w-3.5 h-3.5" /> Auto Branch Check
            </div>
            <div className="text-[11px]">
              Condition:{' '}
              {node.branchRule?.flag
                ? `Has flag "${node.branchRule.flag}"`
                : `${node.branchRule?.statKey || 'stat'} >= ${node.branchRule?.minValue ?? 0}`}
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  node.branchRule?.trueNextNodeKey && onJumpToNodeKey?.(node.branchRule.trueNextNodeKey)
                }
                className="flex-1 py-1 rounded bg-emerald-600/30 border border-emerald-500/40 text-[10px]"
              >
                Test True →
              </button>
              <button
                type="button"
                onClick={() =>
                  node.branchRule?.falseNextNodeKey && onJumpToNodeKey?.(node.branchRule.falseNextNodeKey)
                }
                className="flex-1 py-1 rounded bg-rose-600/30 border border-rose-500/40 text-[10px]"
              >
                Test False →
              </button>
            </div>
          </div>
        ) : node.type === 'chapter_end' ? (
          <div className="rounded-2xl bg-emerald-950/90 border border-emerald-400/50 p-3.5 text-center space-y-1.5">
            <Flag className="w-5 h-5 text-amber-400 mx-auto" />
            <div className="text-xs font-bold text-white">
              {node.chapterEndConfig?.headline || 'Chapter Complete!'}
            </div>
            <div className="text-[11px] text-slate-300">
              {node.chapterEndConfig?.summaryText || 'Rewards unlocked!'}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-950/90 backdrop-blur-md border border-white/15 p-3.5 space-y-1.5">
            {speakerLabel && (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                {node.effect !== 'none' && <Sparkles className="w-2.5 h-2.5 text-amber-400" />}
                {speakerLabel}
              </div>
            )}
            <p className="text-xs text-slate-100 leading-relaxed">{interpolate(node.text)}</p>
            {node.nextNodeKey && (
              <button
                type="button"
                onClick={() => onJumpToNodeKey?.(node.nextNodeKey)}
                className="w-full text-right text-[10px] font-semibold text-emerald-400 hover:text-emerald-300"
              >
                Tap to continue →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
