import 'package:flutter/material.dart';
import '../config/api_config.dart';
import '../models/story_models.dart';
import '../services/api_service.dart';
import 'chapter_player_screen.dart';

class StoryDetailScreen extends StatefulWidget {
  final String storyId;
  const StoryDetailScreen({super.key, required this.storyId});

  @override
  State<StoryDetailScreen> createState() => _StoryDetailScreenState();
}

class _StoryDetailScreenState extends State<StoryDetailScreen> {
  StoryModel? _story;
  List<ChapterModel> _chapters = [];
  List<CharacterModel> _characters = [];
  PlayerProfileModel? _player;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        ApiService.fetchStoryDetail(widget.storyId),
        ApiService.fetchPlayer(),
      ]);
      final detail = results[0] as ({
        StoryModel story,
        List<ChapterModel> chapters,
        List<CharacterModel> characters,
        List<BackgroundModel> backgrounds,
      });
      if (!mounted) return;
      setState(() {
        _story = detail.story;
        _chapters = detail.chapters;
        _characters = detail.characters;
        _player = results[1] as PlayerProfileModel;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    }
  }

  Future<void> _startChapter(ChapterModel chapter) async {
    final story = _story;
    if (story == null) return;
    var save = _player?.saveForStory(story.id);

    // If first time playing this story, open Protagonist Customization modal!
    if (save == null) {
      final custom = await _showCustomizeDialog(story);
      if (custom == null) return;
      final res = await ApiService.startOrUpdateStorySave(
        storyId: story.id,
        customName: custom.name,
        jerseyNumber: custom.jersey,
      );
      _player = res.player;
      save = res.save;
    }

    // Check ticket cost if not already unlocked/completed
    final unlockKey = 'chapter_${chapter.id}';
    final alreadyUnlocked = save.unlockedChoiceKeys.contains(unlockKey) ||
        save.completedChapterIds.contains(chapter.id);

    if (chapter.ticketCost > 0 && !alreadyUnlocked) {
      try {
        final spendRes = await ApiService.spendCurrency(
          storyId: story.id,
          type: 'tickets',
          amount: chapter.ticketCost,
          unlockKey: unlockKey,
        );
        _player = spendRes.player;
        save = spendRes.save;
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Need ${chapter.ticketCost} ticket! Tap Tickets on Home to claim free bonus.')),
        );
        return;
      }
    }

    if (!mounted) return;
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ChapterPlayerScreen(
          story: story,
          chapter: chapter,
          allChapters: _chapters,
          initialSave: save!,
          initialPlayer: _player!,
        ),
      ),
    );
    _load();
  }

  Future<({String name, int jersey})?> _showCustomizeDialog(StoryModel story) {
    final nameCtrl = TextEditingController(text: story.defaultProtagonistName);
    int jersey = story.defaultJerseyNumber;
    return showDialog<({String name, int jersey})>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          backgroundColor: const Color(0xFF0D131F),
          title: const Text('Customize Your Player'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '${story.position} • ${story.clubName}',
                style: const TextStyle(fontSize: 12, color: Color(0xFF34D399)),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Player Name',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Jersey Number:', style: TextStyle(fontSize: 13)),
                  Row(
                    children: [7, 9, 10, 11, 17].map((jerseyNum) {
                      final active = jersey == jerseyNum;
                      return GestureDetector(
                        onTap: () => setModalState(() => jersey = jerseyNum),
                        child: Container(
                          margin: const EdgeInsets.only(left: 6),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: active ? const Color(0xFF10B981) : Colors.white10,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            '#$jerseyNum',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                              color: active ? Colors.black : Colors.white,
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            FilledButton(
              onPressed: () => Navigator.pop(
                ctx,
                (
                  name: nameCtrl.text.trim().isEmpty
                      ? story.defaultProtagonistName
                      : nameCtrl.text.trim(),
                  jersey: jersey,
                ),
              ),
              child: const Text('Kick Off!'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading || _story == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: Color(0xFF10B981))),
      );
    }

    final story = _story!;
    final save = _player?.saveForStory(story.id);

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 280,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              title: Text(
                story.title,
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
              ),
              background: Stack(
                fit: StackFit.expand,
                children: [
                  if (story.coverImage.isNotEmpty)
                    Image.network(
                      ApiConfig.resolveAsset(story.coverImage),
                      fit: BoxFit.cover,
                    ),
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.black.withValues(alpha: 0.25),
                          const Color(0xFF070B12),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              if (save != null)
                IconButton(
                  icon: const Icon(Icons.restart_alt),
                  tooltip: 'Restart Story',
                  onPressed: () async {
                    await ApiService.resetStorySave(story.id);
                    _load();
                  },
                ),
            ],
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      Chip(
                        label: Text(story.genre, style: const TextStyle(fontSize: 11)),
                        backgroundColor: const Color(0xFF10B981).withValues(alpha: 0.2),
                      ),
                      ...story.tags.map(
                        (t) => Chip(
                          label: Text(t, style: const TextStyle(fontSize: 11)),
                          backgroundColor: const Color(0xFF0D131F),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    story.synopsis,
                    style: const TextStyle(fontSize: 13, color: Colors.white70, height: 1.45),
                  ),

                  if (save != null) ...[
                    const SizedBox(height: 16),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0D131F),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.35)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Your Career: #${save.jerseyNumber} ${save.customProtagonistName}',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF34D399),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 12,
                            runSpacing: 6,
                            children: story.statDefinitions.map((def) {
                              final val = save.stats[def.key] ?? def.initialValue;
                              return Text(
                                '${def.label}: $val',
                                style: const TextStyle(fontSize: 12, color: Colors.white70),
                              );
                            }).toList(),
                          ),
                        ],
                      ),
                    ),
                  ],

                  if (_characters.isNotEmpty) ...[
                    const SizedBox(height: 20),
                    const Text(
                      'Squad & Cast',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 118,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _characters.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (context, index) {
                          final c = _characters[index];
                          return Container(
                            width: 88,
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(
                              color: const Color(0xFF0D131F),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: Colors.white10),
                            ),
                            child: Column(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(10),
                                  child: Image.network(
                                    ApiConfig.resolveAsset(c.avatarUrl),
                                    width: 56,
                                    height: 62,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, _, _) =>
                                        const Icon(Icons.person, size: 40),
                                  ),
                                ),
                                const SizedBox(height: 5),
                                Text(
                                  c.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 10, fontWeight: FontWeight.bold),
                                ),
                                Text(
                                  c.role,
                                  maxLines: 1,
                                  style: const TextStyle(
                                      fontSize: 9, color: Color(0xFF34D399)),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                  ],

                  const SizedBox(height: 20),
                  const Text(
                    'Chapters',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 10),
                ],
              ),
            ),
          ),

          SliverList(
            delegate: SliverChildBuilderDelegate(
              (context, index) {
                final ch = _chapters[index];
                final completed = save?.completedChapterIds.contains(ch.id) ?? false;
                final isCurrent = save?.currentChapterId == ch.id;
                return Container(
                  margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0D131F),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: isCurrent
                          ? const Color(0xFF10B981)
                          : Colors.white10,
                    ),
                  ),
                  child: ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    leading: CircleAvatar(
                      backgroundColor: completed
                          ? const Color(0xFF10B981).withValues(alpha: 0.2)
                          : Colors.white10,
                      child: completed
                          ? const Icon(Icons.check, color: Color(0xFF34D399))
                          : Text(
                              '${ch.chapterNumber}',
                              style: const TextStyle(fontWeight: FontWeight.bold),
                            ),
                    ),
                    title: Text(
                      ch.title,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                    ),
                    subtitle: Text(
                      ch.summary,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, color: Colors.white60),
                    ),
                    trailing: FilledButton(
                      onPressed: () => _startChapter(ch),
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF10B981),
                        foregroundColor: Colors.black,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                      ),
                      child: Text(
                        isCurrent
                            ? 'Resume'
                            : ch.ticketCost == 0 || completed
                                ? 'Play'
                                : '🎟️ ${ch.ticketCost}',
                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                      ),
                    ),
                  ),
                );
              },
              childCount: _chapters.length,
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 32)),
        ],
      ),
    );
  }
}
