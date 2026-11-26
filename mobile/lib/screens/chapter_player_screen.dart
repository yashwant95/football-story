import 'dart:async';
import 'package:flutter/material.dart';
import '../config/api_config.dart';
import '../models/story_models.dart';
import '../services/api_service.dart';

class ChapterPlayerScreen extends StatefulWidget {
  final StoryModel story;
  final ChapterModel chapter;
  final List<ChapterModel> allChapters;
  final StorySaveModel initialSave;
  final PlayerProfileModel initialPlayer;

  const ChapterPlayerScreen({
    super.key,
    required this.story,
    required this.chapter,
    required this.allChapters,
    required this.initialSave,
    required this.initialPlayer,
  });

  @override
  State<ChapterPlayerScreen> createState() => _ChapterPlayerScreenState();
}

class _ChapterPlayerScreenState extends State<ChapterPlayerScreen>
    with SingleTickerProviderStateMixin {
  List<SceneNodeModel> _nodes = [];
  Map<String, SceneNodeModel> _nodeMap = {};
  Map<String, CharacterModel> _charMap = {};
  Map<String, BackgroundModel> _bgMap = {};

  SceneNodeModel? _currentNode;
  late PlayerProfileModel _player;
  late Map<String, int> _stats;
  late List<String> _flags;
  late List<String> _unlockedKeys;
  String _selectedOutfit = '';

  bool _loading = true;
  bool _showStatsDrawer = false;
  bool _goalFlash = false;
  String? _statToast;
  int _earnedChapterDiamonds = 0;
  bool _chapterCompletedSent = false;

  // Typewriter animation
  String _visibleText = '';
  String _fullText = '';
  Timer? _typingTimer;
  late AnimationController _shakeController;

  @override
  void initState() {
    super.initState();
    _player = widget.initialPlayer;
    _stats = Map<String, int>.from(widget.initialSave.stats);
    _flags = List<String>.from(widget.initialSave.flags);
    _unlockedKeys = List<String>.from(widget.initialSave.unlockedChoiceKeys);
    _selectedOutfit = widget.initialSave.selectedOutfitName;
    _shakeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 420),
    );
    _loadChapter();
  }

  @override
  void dispose() {
    _typingTimer?.cancel();
    _shakeController.dispose();
    super.dispose();
  }

  Future<void> _loadChapter() async {
    setState(() => _loading = true);
    try {
      final payload = await ApiService.fetchChapterPlayPayload(widget.chapter.id);
      _nodes = payload.nodes;
      _nodeMap = {for (final n in _nodes) n.nodeKey: n};
      _charMap = {for (final c in payload.characters) c.id: c};
      _bgMap = {for (final b in payload.backgrounds) b.id: b};

      String startKey = widget.chapter.startNodeKey;
      if (widget.initialSave.currentChapterId == widget.chapter.id &&
          widget.initialSave.currentNodeKey.isNotEmpty &&
          _nodeMap.containsKey(widget.initialSave.currentNodeKey)) {
        startKey = widget.initialSave.currentNodeKey;
      } else if (startKey.isEmpty && _nodes.isNotEmpty) {
        startKey = _nodes.first.nodeKey;
      }

      setState(() => _loading = false);
      if (startKey.isNotEmpty) {
        _enterNode(startKey);
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Load error: $e')));
    }
  }

  String _interpolate(String raw) {
    return raw
        .replaceAll('{{playerName}}', widget.initialSave.customProtagonistName)
        .replaceAll('{{jerseyNumber}}', widget.initialSave.jerseyNumber.toString())
        .replaceAll('{{clubName}}', widget.story.clubName);
  }

  void _enterNode(String nodeKey) {
    final node = _nodeMap[nodeKey];
    if (node == null) return;

    // Auto-evaluate branch_check nodes immediately!
    if (node.type == 'branch_check') {
      bool passed = false;
      if (node.branchFlag.isNotEmpty) {
        passed = _flags.contains(node.branchFlag);
      } else if (node.branchStatKey.isNotEmpty) {
        passed = (_stats[node.branchStatKey] ?? 0) >= node.branchMinValue;
      }
      final nextKey = passed ? node.branchTrueNodeKey : node.branchFalseNodeKey;
      if (nextKey.isNotEmpty && _nodeMap.containsKey(nextKey)) {
        _enterNode(nextKey);
      }
      return;
    }

    _typingTimer?.cancel();
    final interpolated = _interpolate(node.text);
    setState(() {
      _currentNode = node;
      _fullText = interpolated;
      _visibleText = '';
    });

    if (node.effect == 'shake') {
      _shakeController.forward(from: 0);
    } else if (node.effect == 'flash_goal') {
      _shakeController.forward(from: 0);
      setState(() => _goalFlash = true);
      Future.delayed(const Duration(milliseconds: 700), () {
        if (mounted) setState(() => _goalFlash = false);
      });
    }

    if (node.type == 'chapter_end' && !_chapterCompletedSent) {
      _chapterCompletedSent = true;
      ApiService.completeChapter(
        storyId: widget.story.id,
        chapterId: widget.chapter.id,
        rewardDiamonds: widget.chapter.rewardDiamonds,
        bonusDiamonds: node.endBonusDiamonds,
      ).then((res) {
        if (!mounted) return;
        setState(() {
          _player = res.player;
          _earnedChapterDiamonds = res.earnedDiamonds;
        });
      }).catchError((_) {});
    }

    // Persist progress quietly
    ApiService.saveProgress(
      storyId: widget.story.id,
      currentChapterId: widget.chapter.id,
      currentNodeKey: node.nodeKey,
      stats: _stats,
      flags: _flags,
      selectedOutfitName: _selectedOutfit,
    ).catchError((_) => (player: _player, save: widget.initialSave));

    // Start typewriter effect
    if (interpolated.isNotEmpty) {
      int idx = 0;
      _typingTimer = Timer.periodic(const Duration(milliseconds: 18), (timer) {
        if (!mounted) {
          timer.cancel();
          return;
        }
        idx += 2;
        if (idx >= interpolated.length) {
          setState(() => _visibleText = interpolated);
          timer.cancel();
        } else {
          setState(() => _visibleText = interpolated.substring(0, idx));
        }
      });
    }
  }

  void _handleScreenTap() {
    final node = _currentNode;
    if (node == null) return;

    // Complete typing animation first if still typing
    if (_visibleText.length < _fullText.length) {
      _typingTimer?.cancel();
      setState(() => _visibleText = _fullText);
      return;
    }

    if (node.type == 'narration' || node.type == 'dialogue') {
      if (node.nextNodeKey.isNotEmpty) {
        _enterNode(node.nextNodeKey);
      }
    }
  }

  Future<void> _selectChoice(ChoiceOptionModel choice) async {
    if (choice.isPremium &&
        choice.diamondCost > 0 &&
        !_unlockedKeys.contains(choice.choiceId)) {
      if (_player.diamonds < choice.diamondCost) {
        final claimed = await _showNeedDiamondsDialog(choice.diamondCost);
        if (!claimed) return;
      }
      try {
        final res = await ApiService.spendCurrency(
          storyId: widget.story.id,
          type: 'diamonds',
          amount: choice.diamondCost,
          unlockKey: choice.choiceId,
        );
        setState(() {
          _player = res.player;
          _unlockedKeys = res.save.unlockedChoiceKeys;
        });
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
        return;
      }
    }

    _applyEffects(choice.statEffects, choice.setFlags);
    if (choice.nextNodeKey.isNotEmpty) {
      _enterNode(choice.nextNodeKey);
    }
  }

  Future<void> _selectOutfit(OutfitOptionModel outfit) async {
    if (outfit.isPremium &&
        outfit.diamondCost > 0 &&
        !_unlockedKeys.contains(outfit.outfitId)) {
      if (_player.diamonds < outfit.diamondCost) {
        final claimed = await _showNeedDiamondsDialog(outfit.diamondCost);
        if (!claimed) return;
      }
      try {
        final res = await ApiService.spendCurrency(
          storyId: widget.story.id,
          type: 'diamonds',
          amount: outfit.diamondCost,
          unlockKey: outfit.outfitId,
        );
        setState(() {
          _player = res.player;
          _unlockedKeys = res.save.unlockedChoiceKeys;
        });
      } catch (e) {
        return;
      }
    }

    _selectedOutfit = outfit.name;
    _applyEffects(outfit.statEffects, outfit.setFlags);
    if (outfit.nextNodeKey.isNotEmpty) {
      _enterNode(outfit.nextNodeKey);
    }
  }

  void _applyEffects(Map<String, int> effects, List<String> newFlags) {
    final deltas = <String>[];
    effects.forEach((key, delta) {
      _stats[key] = ((_stats[key] ?? 50) + delta).clamp(0, 100);
      if (delta != 0) {
        deltas.add('${delta > 0 ? '+' : ''}$delta $key');
      }
    });
    for (final f in newFlags) {
      if (!_flags.contains(f)) _flags.add(f);
    }

    if (deltas.isNotEmpty) {
      setState(() => _statToast = deltas.join('  •  '));
      Future.delayed(const Duration(seconds: 2), () {
        if (mounted) setState(() => _statToast = null);
      });
    }
  }

  Future<bool> _showNeedDiamondsDialog(int requiredAmount) async {
    final res = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0D131F),
        title: const Text('Not Enough Diamonds 💎'),
        content: Text(
          'This clutch move requires $requiredAmount Diamonds, and you have ${_player.diamonds}.\nClaim +30 free Diamonds to continue?',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Claim +30 💎'),
          ),
        ],
      ),
    );
    if (res == true) {
      final updated = await ApiService.claimReward(diamonds: 30, tickets: 0);
      setState(() => _player = updated);
      return true;
    }
    return false;
  }

  @override
  Widget build(BuildContext context) {
    if (_loading || _currentNode == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: Color(0xFF10B981))),
      );
    }

    final node = _currentNode!;
    final bgUrl = ApiConfig.resolveAsset(
      node.backgroundUrl.isNotEmpty
          ? node.backgroundUrl
          : (_bgMap[node.backgroundId]?.imageUrl ?? widget.story.bannerImage),
    );
    final speaker = node.speakerCharacterId != null ? _charMap[node.speakerCharacterId] : null;
    final speakerName = node.speakerNameOverride.isNotEmpty
        ? _interpolate(node.speakerNameOverride)
        : (speaker?.name ?? (node.type == 'narration' ? 'Narrator' : ''));

    final nodeIndex = _nodes.indexWhere((n) => n.nodeKey == node.nodeKey);
    final progress = _nodes.isEmpty ? 0.0 : (nodeIndex + 1) / _nodes.length;

    return Scaffold(
      body: AnimatedBuilder(
        animation: _shakeController,
        builder: (context, child) {
          final t = _shakeController.value;
          final dx = t > 0 && t < 1 ? (6 * (1 - t) * ((t * 25).floor().isEven ? 1 : -1)) : 0.0;
          return Transform.translate(offset: Offset(dx, 0), child: child);
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: _handleScreenTap,
          child: Stack(
            fit: StackFit.expand,
            children: [
              // Animated Background
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 500),
                child: bgUrl.isNotEmpty
                    ? Image.network(
                        bgUrl,
                        key: ValueKey(bgUrl),
                        fit: BoxFit.cover,
                        width: double.infinity,
                        height: double.infinity,
                        errorBuilder: (_, _, _) =>
                            Container(color: const Color(0xFF070B12)),
                      )
                    : Container(color: const Color(0xFF070B12)),
              ),

              // Cinematic Vignette
              Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.65),
                      Colors.black.withValues(alpha: 0.15),
                      Colors.black.withValues(alpha: 0.92),
                    ],
                    stops: const [0.0, 0.45, 1.0],
                  ),
                ),
              ),

              // Goal Flash Overlay
              if (_goalFlash)
                AnimatedOpacity(
                  opacity: _goalFlash ? 0.55 : 0.0,
                  duration: const Duration(milliseconds: 250),
                  child: Container(color: const Color(0xFF10B981)),
                ),

              // Character Portrait Stage
              if (speaker != null && node.characterPosition != 'none')
                Positioned(
                  bottom: node.type == 'choice' ? 270 : 185,
                  left: node.characterPosition == 'left' ? 16 : null,
                  right: node.characterPosition == 'right' ? 16 : null,
                  child: Align(
                    alignment: node.characterPosition == 'center'
                        ? Alignment.center
                        : Alignment.bottomCenter,
                    child: SizedBox(
                      width: node.characterPosition == 'center'
                          ? MediaQuery.of(context).size.width
                          : 210,
                      child: Center(
                        child: Container(
                          width: 190,
                          height: 255,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(22),
                            border: Border.all(
                              color: const Color(0xFF10B981).withValues(alpha: 0.6),
                              width: 2,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.6),
                                blurRadius: 24,
                                offset: const Offset(0, 10),
                              ),
                            ],
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: Image.network(
                            ApiConfig.resolveAsset(speaker.imageForExpression(node.expression)),
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) => const Icon(Icons.person, size: 72),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

              // Top HUD
              SafeArea(
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      child: Row(
                        children: [
                          IconButton(
                            onPressed: () => Navigator.pop(context),
                            style: IconButton.styleFrom(
                              backgroundColor: Colors.black54,
                            ),
                            icon: const Icon(Icons.arrow_back, color: Colors.white),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Ch ${widget.chapter.chapterNumber}: ${widget.chapter.title}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 12, fontWeight: FontWeight.bold),
                                ),
                                const SizedBox(height: 4),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(4),
                                  child: LinearProgressIndicator(
                                    value: progress.clamp(0.05, 1.0),
                                    minHeight: 5,
                                    backgroundColor: Colors.white24,
                                    color: const Color(0xFF10B981),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          GestureDetector(
                            onTap: () => setState(() => _showStatsDrawer = !_showStatsDrawer),
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.black54,
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(color: Colors.white24),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.diamond, size: 14, color: Color(0xFF38BDF8)),
                                  const SizedBox(width: 4),
                                  Text(
                                    '${_player.diamonds}',
                                    style: const TextStyle(
                                        fontSize: 12, fontWeight: FontWeight.bold),
                                  ),
                                  const SizedBox(width: 6),
                                  const Icon(Icons.bar_chart,
                                      size: 15, color: Color(0xFF34D399)),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    // Expandable Stats Panel
                    if (_showStatsDrawer)
                      Container(
                        margin: const EdgeInsets.symmetric(horizontal: 14),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF0D131F).withValues(alpha: 0.94),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: Colors.white12),
                        ),
                        child: Column(
                          children: widget.story.statDefinitions.map((def) {
                            final v = _stats[def.key] ?? def.initialValue;
                            return Padding(
                              padding: const EdgeInsets.symmetric(vertical: 3),
                              child: Row(
                                children: [
                                  SizedBox(
                                    width: 100,
                                    child: Text(def.label,
                                        style: const TextStyle(
                                            fontSize: 11, color: Colors.white70)),
                                  ),
                                  Expanded(
                                    child: LinearProgressIndicator(
                                      value: v / 100,
                                      minHeight: 6,
                                      backgroundColor: Colors.white12,
                                      color: const Color(0xFF10B981),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text('$v',
                                      style: const TextStyle(
                                          fontSize: 11, fontWeight: FontWeight.bold)),
                                ],
                              ),
                            );
                          }).toList(),
                        ),
                      ),

                    // Floating Stat Delta Toast
                    if (_statToast != null)
                      Container(
                        margin: const EdgeInsets.only(top: 10),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981),
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: const [BoxShadow(color: Colors.black45, blurRadius: 10)],
                        ),
                        child: Text(
                          _statToast!,
                          style: const TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.w800,
                            fontSize: 12,
                          ),
                        ),
                      ),
                  ],
                ),
              ),

              // Bottom Interactive Area
              Positioned(
                left: 14,
                right: 14,
                bottom: 20,
                child: SafeArea(
                  top: false,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (node.type == 'choice') ...[
                        ...node.choices.map((choice) {
                          final unlocked = _unlockedKeys.contains(choice.choiceId);
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: InkWell(
                              onTap: () => _selectChoice(choice),
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 16, vertical: 13),
                                decoration: BoxDecoration(
                                  gradient: choice.isPremium
                                      ? const LinearGradient(
                                          colors: [Color(0xFF1E293B), Color(0xFF0F3D3E)],
                                        )
                                      : null,
                                  color: choice.isPremium ? null : const Color(0xFF0D131F),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: choice.isPremium
                                        ? const Color(0xFFF59E0B)
                                        : Colors.white24,
                                    width: choice.isPremium ? 1.5 : 1,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          if (choice.badge.isNotEmpty)
                                            Text(
                                              choice.badge,
                                              style: TextStyle(
                                                fontSize: 10,
                                                fontWeight: FontWeight.w800,
                                                color: choice.isPremium
                                                    ? const Color(0xFFFBBF24)
                                                    : const Color(0xFF34D399),
                                              ),
                                            ),
                                          Text(
                                            choice.label,
                                            style: const TextStyle(
                                              fontSize: 14,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (choice.isPremium && !unlocked)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 10, vertical: 5),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF38BDF8).withValues(alpha: 0.2),
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: Text(
                                          '💎 ${choice.diamondCost}',
                                          style: const TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w800,
                                            color: Color(0xFF38BDF8),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        }),
                      ],

                      if (node.type == 'outfit_select') ...[
                        ...node.outfits.map((outfit) {
                          final unlocked = _unlockedKeys.contains(outfit.outfitId);
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: InkWell(
                              onTap: () => _selectOutfit(outfit),
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF0D131F),
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: outfit.isPremium
                                        ? const Color(0xFFF59E0B)
                                        : Colors.white24,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    const Icon(Icons.checkroom, color: Color(0xFF34D399)),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(outfit.name,
                                              style: const TextStyle(
                                                  fontWeight: FontWeight.bold, fontSize: 13)),
                                          Text(outfit.description,
                                              style: const TextStyle(
                                                  fontSize: 11, color: Colors.white60)),
                                        ],
                                      ),
                                    ),
                                    if (outfit.isPremium && !unlocked)
                                      Text(
                                        '💎 ${outfit.diamondCost}',
                                        style: const TextStyle(
                                            fontWeight: FontWeight.bold,
                                            color: Color(0xFF38BDF8)),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        }),
                      ],

                      if (node.type == 'chapter_end')
                        Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0D131F).withValues(alpha: 0.96),
                            borderRadius: BorderRadius.circular(22),
                            border: Border.all(color: const Color(0xFF10B981)),
                          ),
                          child: Column(
                            children: [
                              const Icon(Icons.emoji_events,
                                  size: 44, color: Color(0xFFF59E0B)),
                              const SizedBox(height: 8),
                              Text(
                                node.endHeadline,
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                    fontSize: 18, fontWeight: FontWeight.w800),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                node.endSummaryText,
                                textAlign: TextAlign.center,
                                style: const TextStyle(fontSize: 13, color: Colors.white70),
                              ),
                              if (_earnedChapterDiamonds > 0) ...[
                                const SizedBox(height: 10),
                                Chip(
                                  label: Text('+$_earnedChapterDiamonds Diamonds Earned! 💎'),
                                  backgroundColor:
                                      const Color(0xFF38BDF8).withValues(alpha: 0.2),
                                ),
                              ],
                              const SizedBox(height: 14),
                              SizedBox(
                                width: double.infinity,
                                child: FilledButton(
                                  onPressed: () => Navigator.pop(context),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: const Color(0xFF10B981),
                                    foregroundColor: Colors.black,
                                  ),
                                  child: const Text(
                                    'Continue Career',
                                    style: TextStyle(fontWeight: FontWeight.w800),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      else
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0D131F).withValues(alpha: 0.94),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: Colors.white12),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (speakerName.isNotEmpty)
                                Container(
                                  margin: const EdgeInsets.only(bottom: 6),
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF10B981).withValues(alpha: 0.2),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    speakerName,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      color: Color(0xFF34D399),
                                    ),
                                  ),
                                ),
                              Text(
                                _visibleText,
                                style: const TextStyle(
                                  fontSize: 15,
                                  height: 1.45,
                                  color: Colors.white,
                                ),
                              ),
                              if (node.type == 'narration' || node.type == 'dialogue')
                                const Padding(
                                  padding: EdgeInsets.only(top: 8),
                                  child: Align(
                                    alignment: Alignment.centerRight,
                                    child: Text(
                                      'Tap to continue ▶',
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: Color(0xFF34D399),
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
