import 'package:flutter/material.dart';
import '../config/api_config.dart';
import '../models/story_models.dart';
import '../services/api_service.dart';
import 'story_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<StoryModel> _stories = [];
  PlayerProfileModel? _player;
  String _selectedGenre = 'All';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        ApiService.fetchPublishedStories(),
        ApiService.fetchPlayer(),
      ]);
      if (!mounted) return;
      setState(() {
        _stories = results[0] as List<StoryModel>;
        _player = results[1] as PlayerProfileModel;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _claimFreeBonus() async {
    try {
      final updated = await ApiService.claimReward(diamonds: 30, tickets: 3);
      if (!mounted) return;
      setState(() => _player = updated);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Daily Kickoff Bonus: +30 Diamonds & +3 Tickets!'),
          backgroundColor: Color(0xFF059669),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not claim bonus: $e')),
      );
    }
  }

  Future<void> _openServerSettings() async {
    final controller = TextEditingController(text: ApiConfig.baseUrl);
    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0D131F),
        title: const Text('Backend Server URL'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Android Emulator uses http://10.0.2.2:5000.\nFor a physical phone, enter your PC LAN IP (e.g. http://192.168.1.10:5000).',
              style: TextStyle(fontSize: 12, color: Colors.white70),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: controller,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                labelText: 'API Base URL',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Save & Reload'),
          ),
        ],
      ),
    );

    if (saved == true) {
      await ApiConfig.setBaseUrl(controller.text);
      _loadData();
    }
  }

  @override
  Widget build(BuildContext context) {
    final genres = <String>{'All', ..._stories.map((s) => s.genre)}.toList();
    final filtered = _selectedGenre == 'All'
        ? _stories
        : _stories.where((s) => s.genre == _selectedGenre).toList();
    final featured = _stories.where((s) => s.isFeatured).toList();

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _loadData,
          color: const Color(0xFF10B981),
          child: CustomScrollView(
            slivers: [
              // Top App Header
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFF10B981), Color(0xFF0D9488)],
                          ),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.sports_soccer, color: Colors.white),
                      ),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'KICKOFF CHAPTERS',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                                letterSpacing: 0.6,
                              ),
                            ),
                            Text(
                              'Interactive Football Stories',
                              style: TextStyle(fontSize: 11, color: Color(0xFF34D399)),
                            ),
                          ],
                        ),
                      ),
                      _CurrencyPill(
                        icon: Icons.diamond,
                        color: const Color(0xFF38BDF8),
                        value: '${_player?.diamonds ?? 60}',
                        onTap: _claimFreeBonus,
                      ),
                      const SizedBox(width: 6),
                      _CurrencyPill(
                        icon: Icons.confirmation_number,
                        color: const Color(0xFFF59E0B),
                        value: '${_player?.tickets ?? 5}',
                        onTap: _claimFreeBonus,
                      ),
                      IconButton(
                        onPressed: _openServerSettings,
                        icon: const Icon(Icons.tune, size: 20, color: Colors.white70),
                        tooltip: 'Server URL',
                      ),
                    ],
                  ),
                ),
              ),

              if (_loading)
                const SliverFillRemaining(
                  child: Center(
                    child: CircularProgressIndicator(color: Color(0xFF10B981)),
                  ),
                )
              else if (_error != null)
                SliverFillRemaining(
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.cloud_off, size: 48, color: Colors.amber),
                          const SizedBox(height: 12),
                          const Text(
                            'Cannot connect to Story Server',
                            style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Server: ${ApiConfig.baseUrl}\n$_error',
                            textAlign: TextAlign.center,
                            style: const TextStyle(fontSize: 12, color: Colors.white60),
                          ),
                          const SizedBox(height: 16),
                          Wrap(
                            spacing: 10,
                            children: [
                              FilledButton.icon(
                                onPressed: _loadData,
                                icon: const Icon(Icons.refresh),
                                label: const Text('Retry'),
                              ),
                              OutlinedButton.icon(
                                onPressed: _openServerSettings,
                                icon: const Icon(Icons.settings),
                                label: const Text('Change URL'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                )
              else ...[
                // Featured Carousel
                if (featured.isNotEmpty)
                  SliverToBoxAdapter(
                    child: SizedBox(
                      height: 215,
                      child: PageView.builder(
                        controller: PageController(viewportFraction: 0.9),
                        itemCount: featured.length,
                        itemBuilder: (context, index) {
                          final story = featured[index];
                          final save = _player?.saveForStory(story.id);
                          return GestureDetector(
                            onTap: () => _openStory(story),
                            child: Container(
                              margin: const EdgeInsets.only(right: 12, top: 4, bottom: 4),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(color: Colors.white12),
                                image: story.bannerImage.isNotEmpty || story.coverImage.isNotEmpty
                                    ? DecorationImage(
                                        image: NetworkImage(
                                          ApiConfig.resolveAsset(
                                            story.bannerImage.isNotEmpty
                                                ? story.bannerImage
                                                : story.coverImage,
                                          ),
                                        ),
                                        fit: BoxFit.cover,
                                      )
                                    : null,
                              ),
                              child: Container(
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(20),
                                  gradient: LinearGradient(
                                    begin: Alignment.topCenter,
                                    end: Alignment.bottomCenter,
                                    colors: [
                                      Colors.black.withValues(alpha: 0.15),
                                      Colors.black.withValues(alpha: 0.9),
                                    ],
                                  ),
                                ),
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Row(
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                              horizontal: 10, vertical: 4),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFF10B981),
                                            borderRadius: BorderRadius.circular(20),
                                          ),
                                          child: Text(
                                            save != null ? 'CONTINUE SEASON' : 'FEATURED',
                                            style: const TextStyle(
                                              fontSize: 10,
                                              fontWeight: FontWeight.w800,
                                              color: Colors.black,
                                            ),
                                          ),
                                        ),
                                        const Spacer(),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                              horizontal: 8, vertical: 4),
                                          decoration: BoxDecoration(
                                            color: Colors.black54,
                                            borderRadius: BorderRadius.circular(12),
                                          ),
                                          child: Text(
                                            '${story.chapterCount} Chapters',
                                            style: const TextStyle(
                                                fontSize: 11, color: Colors.white70),
                                          ),
                                        ),
                                      ],
                                    ),
                                    Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          story.title,
                                          style: const TextStyle(
                                            fontSize: 19,
                                            fontWeight: FontWeight.w800,
                                            color: Colors.white,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          story.subtitle,
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 12,
                                            color: Colors.white70,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ),

                // Genre Filter Chips
                SliverToBoxAdapter(
                  child: SizedBox(
                    height: 52,
                    child: ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      scrollDirection: Axis.horizontal,
                      itemCount: genres.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final g = genres[index];
                        final selected = g == _selectedGenre;
                        return ChoiceChip(
                          label: Text(g),
                          selected: selected,
                          onSelected: (_) => setState(() => _selectedGenre = g),
                          selectedColor: const Color(0xFF10B981),
                          backgroundColor: const Color(0xFF0D131F),
                          labelStyle: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: selected ? Colors.black : Colors.white70,
                          ),
                        );
                      },
                    ),
                  ),
                ),

                // Library Grid
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  sliver: SliverGrid(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      childAspectRatio: 0.62,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 14,
                    ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) {
                        final story = filtered[index];
                        final save = _player?.saveForStory(story.id);
                        return _StoryBookCard(
                          story: story,
                          hasSave: save != null,
                          onTap: () => _openStory(story),
                        );
                      },
                      childCount: filtered.length,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openStory(StoryModel story) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => StoryDetailScreen(storyId: story.id),
      ),
    );
    _loadData();
  }
}

class _CurrencyPill extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String value;
  final VoidCallback onTap;

  const _CurrencyPill({
    required this.icon,
    required this.color,
    required this.value,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: const Color(0xFF0D131F),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: Colors.white12),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: color),
            const SizedBox(width: 4),
            Text(
              value,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
            ),
          ],
        ),
      ),
    );
  }
}

class _StoryBookCard extends StatelessWidget {
  final StoryModel story;
  final bool hasSave;
  final VoidCallback onTap;

  const _StoryBookCard({
    required this.story,
    required this.hasSave,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: const Color(0xFF0D131F),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white10),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (story.coverImage.isNotEmpty)
                    Image.network(
                      ApiConfig.resolveAsset(story.coverImage),
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => Container(
                        color: const Color(0xFF141D2E),
                        child: const Icon(Icons.sports_soccer, size: 42, color: Colors.white24),
                      ),
                    ),
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: hasSave ? const Color(0xFF10B981) : Colors.black.withValues(alpha: 0.7),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        hasSave ? 'PLAYING' : story.genre,
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                          color: hasSave ? Colors.black : Colors.white,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    story.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                      height: 1.2,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${story.chapterCount} Chapters • ${story.clubName}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11, color: Colors.white54),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
