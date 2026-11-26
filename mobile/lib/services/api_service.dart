import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/api_config.dart';
import '../models/story_models.dart';

class ApiService {
  static const String _playerIdKey = 'episode_player_id';

  static Future<String> getPlayerId() async {
    final prefs = await SharedPreferences.getInstance();
    var id = prefs.getString(_playerIdKey);
    if (id == null || id.isEmpty) {
      final rand = Random().nextInt(999999);
      id = 'player_${DateTime.now().millisecondsSinceEpoch}_$rand';
      await prefs.setString(_playerIdKey, id);
    }
    return id;
  }

  static Future<Map<String, dynamic>> _get(String path) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final res = await http.get(uri).timeout(const Duration(seconds: 10));
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(body['error'] ?? 'HTTP ${res.statusCode}');
    }
    return body;
  }

  static Future<Map<String, dynamic>> _post(String path, Map<String, dynamic> payload) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final res = await http
        .post(
          uri,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode(payload),
        )
        .timeout(const Duration(seconds: 10));
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(body['error'] ?? 'HTTP ${res.statusCode}');
    }
    return body;
  }

  static Future<List<StoryModel>> fetchPublishedStories() async {
    final data = await _get('/api/stories?published=true');
    return (data['stories'] as List<dynamic>? ?? [])
        .map((e) => StoryModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  static Future<({
    StoryModel story,
    List<ChapterModel> chapters,
    List<CharacterModel> characters,
    List<BackgroundModel> backgrounds,
  })> fetchStoryDetail(String storyId) async {
    final data = await _get('/api/stories/$storyId?published=true');
    return (
      story: StoryModel.fromJson(data['story'] as Map<String, dynamic>),
      chapters: (data['chapters'] as List<dynamic>? ?? [])
          .map((e) => ChapterModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      characters: (data['characters'] as List<dynamic>? ?? [])
          .map((e) => CharacterModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      backgrounds: (data['backgrounds'] as List<dynamic>? ?? [])
          .map((e) => BackgroundModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  static Future<({
    StoryModel story,
    ChapterModel chapter,
    List<SceneNodeModel> nodes,
    List<CharacterModel> characters,
    List<BackgroundModel> backgrounds,
  })> fetchChapterPlayPayload(String chapterId) async {
    final data = await _get('/api/chapters/$chapterId/play');
    return (
      story: StoryModel.fromJson(data['story'] as Map<String, dynamic>),
      chapter: ChapterModel.fromJson(data['chapter'] as Map<String, dynamic>),
      nodes: (data['nodes'] as List<dynamic>? ?? [])
          .map((e) => SceneNodeModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      characters: (data['characters'] as List<dynamic>? ?? [])
          .map((e) => CharacterModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      backgrounds: (data['backgrounds'] as List<dynamic>? ?? [])
          .map((e) => BackgroundModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  static Future<PlayerProfileModel> fetchPlayer() async {
    final playerId = await getPlayerId();
    final data = await _get('/api/player/$playerId');
    return PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>);
  }

  static Future<({PlayerProfileModel player, StorySaveModel save})> startOrUpdateStorySave({
    required String storyId,
    required String customName,
    required int jerseyNumber,
  }) async {
    final playerId = await getPlayerId();
    final data = await _post('/api/player/$playerId/stories/$storyId/start', {
      'customProtagonistName': customName,
      'jerseyNumber': jerseyNumber,
    });
    return (
      player: PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>),
      save: StorySaveModel.fromJson(data['save'] as Map<String, dynamic>),
    );
  }

  static Future<({PlayerProfileModel player, StorySaveModel save})> saveProgress({
    required String storyId,
    required String currentChapterId,
    required String currentNodeKey,
    required Map<String, int> stats,
    required List<String> flags,
    String? selectedOutfitName,
  }) async {
    final playerId = await getPlayerId();
    final data = await _post('/api/player/$playerId/stories/$storyId/progress', {
      'currentChapterId': currentChapterId,
      'currentNodeKey': currentNodeKey,
      'stats': stats,
      'flags': flags,
      'selectedOutfitName': ?selectedOutfitName,
    });
    return (
      player: PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>),
      save: StorySaveModel.fromJson(data['save'] as Map<String, dynamic>),
    );
  }

  static Future<({PlayerProfileModel player, StorySaveModel save})> spendCurrency({
    required String storyId,
    required String type,
    required int amount,
    required String unlockKey,
  }) async {
    final playerId = await getPlayerId();
    final data = await _post('/api/player/$playerId/stories/$storyId/spend', {
      'type': type,
      'amount': amount,
      'unlockKey': unlockKey,
    });
    return (
      player: PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>),
      save: StorySaveModel.fromJson(data['save'] as Map<String, dynamic>),
    );
  }

  static Future<({PlayerProfileModel player, StorySaveModel save, int earnedDiamonds})>
      completeChapter({
    required String storyId,
    required String chapterId,
    required int rewardDiamonds,
    required int bonusDiamonds,
  }) async {
    final playerId = await getPlayerId();
    final data = await _post('/api/player/$playerId/stories/$storyId/complete-chapter', {
      'chapterId': chapterId,
      'rewardDiamonds': rewardDiamonds,
      'bonusDiamonds': bonusDiamonds,
    });
    return (
      player: PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>),
      save: StorySaveModel.fromJson(data['save'] as Map<String, dynamic>),
      earnedDiamonds: (data['earnedDiamonds'] as num?)?.toInt() ?? 0,
    );
  }

  static Future<PlayerProfileModel> claimReward({int diamonds = 30, int tickets = 3}) async {
    final playerId = await getPlayerId();
    final data = await _post('/api/player/$playerId/reward', {
      'diamonds': diamonds,
      'tickets': tickets,
    });
    return PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>);
  }

  static Future<PlayerProfileModel> resetStorySave(String storyId) async {
    final playerId = await getPlayerId();
    final uri = Uri.parse('${ApiConfig.baseUrl}/api/player/$playerId/stories/$storyId');
    final res = await http.delete(uri).timeout(const Duration(seconds: 10));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return PlayerProfileModel.fromJson(data['player'] as Map<String, dynamic>);
  }
}
