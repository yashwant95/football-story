class StatDefinitionModel {
  final String key;
  final String label;
  final String icon;
  final int initialValue;
  final String color;

  StatDefinitionModel({
    required this.key,
    required this.label,
    required this.icon,
    required this.initialValue,
    required this.color,
  });

  factory StatDefinitionModel.fromJson(Map<String, dynamic> json) {
    return StatDefinitionModel(
      key: json['key'] ?? '',
      label: json['label'] ?? '',
      icon: json['icon'] ?? 'bolt',
      initialValue: (json['initialValue'] as num?)?.toInt() ?? 50,
      color: json['color'] ?? '#10B981',
    );
  }
}

class StoryModel {
  final String id;
  final String title;
  final String slug;
  final String subtitle;
  final String synopsis;
  final String genre;
  final List<String> tags;
  final String coverImage;
  final String bannerImage;
  final bool isPublished;
  final bool isFeatured;
  final int chapterCount;
  final int playCount;
  final String defaultProtagonistName;
  final int defaultJerseyNumber;
  final String position;
  final String clubName;
  final List<StatDefinitionModel> statDefinitions;

  StoryModel({
    required this.id,
    required this.title,
    required this.slug,
    required this.subtitle,
    required this.synopsis,
    required this.genre,
    required this.tags,
    required this.coverImage,
    required this.bannerImage,
    required this.isPublished,
    required this.isFeatured,
    required this.chapterCount,
    required this.playCount,
    required this.defaultProtagonistName,
    required this.defaultJerseyNumber,
    required this.position,
    required this.clubName,
    required this.statDefinitions,
  });

  factory StoryModel.fromJson(Map<String, dynamic> json) {
    final prot = (json['protagonistConfig'] as Map<String, dynamic>?) ?? {};
    return StoryModel(
      id: json['_id'] ?? '',
      title: json['title'] ?? '',
      slug: json['slug'] ?? '',
      subtitle: json['subtitle'] ?? '',
      synopsis: json['synopsis'] ?? '',
      genre: json['genre'] ?? 'Football Drama',
      tags: List<String>.from(json['tags'] ?? const []),
      coverImage: json['coverImage'] ?? '',
      bannerImage: json['bannerImage'] ?? '',
      isPublished: json['isPublished'] ?? false,
      isFeatured: json['isFeatured'] ?? false,
      chapterCount: (json['chapterCount'] as num?)?.toInt() ?? 0,
      playCount: (json['playCount'] as num?)?.toInt() ?? 0,
      defaultProtagonistName: prot['defaultName'] ?? 'Alex Hunter',
      defaultJerseyNumber: (prot['defaultJerseyNumber'] as num?)?.toInt() ?? 9,
      position: prot['position'] ?? 'Striker (ST)',
      clubName: prot['clubName'] ?? 'Northbridge United',
      statDefinitions: (json['statDefinitions'] as List<dynamic>? ?? [])
          .map((e) => StatDefinitionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class CharacterModel {
  final String id;
  final String name;
  final String role;
  final String club;
  final String bio;
  final String accentColor;
  final String avatarUrl;
  final Map<String, String> expressions;

  CharacterModel({
    required this.id,
    required this.name,
    required this.role,
    required this.club,
    required this.bio,
    required this.accentColor,
    required this.avatarUrl,
    required this.expressions,
  });

  factory CharacterModel.fromJson(Map<String, dynamic> json) {
    final expMap = <String, String>{};
    if (json['expressions'] is Map) {
      (json['expressions'] as Map).forEach((k, v) {
        if (v != null) expMap[k.toString()] = v.toString();
      });
    }
    return CharacterModel(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      role: json['role'] ?? '',
      club: json['club'] ?? '',
      bio: json['bio'] ?? '',
      accentColor: json['accentColor'] ?? '#10B981',
      avatarUrl: json['avatarUrl'] ?? '',
      expressions: expMap,
    );
  }

  String imageForExpression(String expression) {
    return expressions[expression] ?? avatarUrl;
  }
}

class BackgroundModel {
  final String id;
  final String name;
  final String imageUrl;

  BackgroundModel({required this.id, required this.name, required this.imageUrl});

  factory BackgroundModel.fromJson(Map<String, dynamic> json) {
    return BackgroundModel(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      imageUrl: json['imageUrl'] ?? '',
    );
  }
}

class ChapterModel {
  final String id;
  final String storyId;
  final int chapterNumber;
  final String title;
  final String summary;
  final String thumbnailUrl;
  final int ticketCost;
  final int rewardDiamonds;
  final bool isPublished;
  final String startNodeKey;

  ChapterModel({
    required this.id,
    required this.storyId,
    required this.chapterNumber,
    required this.title,
    required this.summary,
    required this.thumbnailUrl,
    required this.ticketCost,
    required this.rewardDiamonds,
    required this.isPublished,
    required this.startNodeKey,
  });

  factory ChapterModel.fromJson(Map<String, dynamic> json) {
    return ChapterModel(
      id: json['_id'] ?? '',
      storyId: json['storyId'] ?? '',
      chapterNumber: (json['chapterNumber'] as num?)?.toInt() ?? 1,
      title: json['title'] ?? '',
      summary: json['summary'] ?? '',
      thumbnailUrl: json['thumbnailUrl'] ?? '',
      ticketCost: (json['ticketCost'] as num?)?.toInt() ?? 1,
      rewardDiamonds: (json['rewardDiamonds'] as num?)?.toInt() ?? 10,
      isPublished: json['isPublished'] ?? true,
      startNodeKey: json['startNodeKey'] ?? '',
    );
  }
}

class ChoiceOptionModel {
  final String choiceId;
  final String label;
  final String badge;
  final bool isPremium;
  final int diamondCost;
  final String nextNodeKey;
  final Map<String, int> statEffects;
  final List<String> setFlags;
  final String conditionFlag;

  ChoiceOptionModel({
    required this.choiceId,
    required this.label,
    required this.badge,
    required this.isPremium,
    required this.diamondCost,
    required this.nextNodeKey,
    required this.statEffects,
    required this.setFlags,
    required this.conditionFlag,
  });

  factory ChoiceOptionModel.fromJson(Map<String, dynamic> json) {
    final effects = <String, int>{};
    if (json['statEffects'] is Map) {
      (json['statEffects'] as Map).forEach((k, v) {
        if (v is num) effects[k.toString()] = v.toInt();
      });
    }
    return ChoiceOptionModel(
      choiceId: json['choiceId'] ?? '',
      label: json['label'] ?? '',
      badge: json['badge'] ?? '',
      isPremium: json['isPremium'] ?? false,
      diamondCost: (json['diamondCost'] as num?)?.toInt() ?? 0,
      nextNodeKey: json['nextNodeKey'] ?? '',
      statEffects: effects,
      setFlags: List<String>.from(json['setFlags'] ?? const []),
      conditionFlag: json['conditionFlag'] ?? '',
    );
  }
}

class OutfitOptionModel {
  final String outfitId;
  final String name;
  final String description;
  final String imageUrl;
  final bool isPremium;
  final int diamondCost;
  final Map<String, int> statEffects;
  final List<String> setFlags;
  final String nextNodeKey;

  OutfitOptionModel({
    required this.outfitId,
    required this.name,
    required this.description,
    required this.imageUrl,
    required this.isPremium,
    required this.diamondCost,
    required this.statEffects,
    required this.setFlags,
    required this.nextNodeKey,
  });

  factory OutfitOptionModel.fromJson(Map<String, dynamic> json) {
    final effects = <String, int>{};
    if (json['statEffects'] is Map) {
      (json['statEffects'] as Map).forEach((k, v) {
        if (v is num) effects[k.toString()] = v.toInt();
      });
    }
    return OutfitOptionModel(
      outfitId: json['outfitId'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      imageUrl: json['imageUrl'] ?? '',
      isPremium: json['isPremium'] ?? false,
      diamondCost: (json['diamondCost'] as num?)?.toInt() ?? 0,
      statEffects: effects,
      setFlags: List<String>.from(json['setFlags'] ?? const []),
      nextNodeKey: json['nextNodeKey'] ?? '',
    );
  }
}

class SceneNodeModel {
  final String id;
  final String nodeKey;
  final int order;
  final String type;
  final String? backgroundId;
  final String backgroundUrl;
  final String? speakerCharacterId;
  final String speakerNameOverride;
  final String expression;
  final String characterPosition;
  final String text;
  final String effect;
  final String nextNodeKey;
  final List<ChoiceOptionModel> choices;
  final List<OutfitOptionModel> outfits;
  final String branchFlag;
  final String branchStatKey;
  final int branchMinValue;
  final String branchTrueNodeKey;
  final String branchFalseNodeKey;
  final String endHeadline;
  final String endSummaryText;
  final int endBonusDiamonds;

  SceneNodeModel({
    required this.id,
    required this.nodeKey,
    required this.order,
    required this.type,
    required this.backgroundId,
    required this.backgroundUrl,
    required this.speakerCharacterId,
    required this.speakerNameOverride,
    required this.expression,
    required this.characterPosition,
    required this.text,
    required this.effect,
    required this.nextNodeKey,
    required this.choices,
    required this.outfits,
    required this.branchFlag,
    required this.branchStatKey,
    required this.branchMinValue,
    required this.branchTrueNodeKey,
    required this.branchFalseNodeKey,
    required this.endHeadline,
    required this.endSummaryText,
    required this.endBonusDiamonds,
  });

  factory SceneNodeModel.fromJson(Map<String, dynamic> json) {
    final branch = (json['branchRule'] as Map<String, dynamic>?) ?? {};
    final endCfg = (json['chapterEndConfig'] as Map<String, dynamic>?) ?? {};
    return SceneNodeModel(
      id: json['_id'] ?? '',
      nodeKey: json['nodeKey'] ?? '',
      order: (json['order'] as num?)?.toInt() ?? 0,
      type: json['type'] ?? 'dialogue',
      backgroundId: json['backgroundId'],
      backgroundUrl: json['backgroundUrl'] ?? '',
      speakerCharacterId: json['speakerCharacterId'],
      speakerNameOverride: json['speakerNameOverride'] ?? '',
      expression: json['expression'] ?? 'neutral',
      characterPosition: json['characterPosition'] ?? 'center',
      text: json['text'] ?? '',
      effect: json['effect'] ?? 'none',
      nextNodeKey: json['nextNodeKey'] ?? '',
      choices: (json['choices'] as List<dynamic>? ?? [])
          .map((e) => ChoiceOptionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      outfits: (json['outfits'] as List<dynamic>? ?? [])
          .map((e) => OutfitOptionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      branchFlag: branch['flag'] ?? '',
      branchStatKey: branch['statKey'] ?? '',
      branchMinValue: (branch['minValue'] as num?)?.toInt() ?? 0,
      branchTrueNodeKey: branch['trueNextNodeKey'] ?? '',
      branchFalseNodeKey: branch['falseNextNodeKey'] ?? '',
      endHeadline: endCfg['headline'] ?? 'Full Time!',
      endSummaryText: endCfg['summaryText'] ?? '',
      endBonusDiamonds: (endCfg['bonusDiamonds'] as num?)?.toInt() ?? 0,
    );
  }
}

class StorySaveModel {
  final String storyId;
  final String customProtagonistName;
  final int jerseyNumber;
  final String? currentChapterId;
  final String currentNodeKey;
  final Map<String, int> stats;
  final List<String> flags;
  final List<String> completedChapterIds;
  final List<String> unlockedChoiceKeys;
  final String selectedOutfitName;

  StorySaveModel({
    required this.storyId,
    required this.customProtagonistName,
    required this.jerseyNumber,
    required this.currentChapterId,
    required this.currentNodeKey,
    required this.stats,
    required this.flags,
    required this.completedChapterIds,
    required this.unlockedChoiceKeys,
    required this.selectedOutfitName,
  });

  factory StorySaveModel.fromJson(Map<String, dynamic> json) {
    final statMap = <String, int>{};
    if (json['stats'] is Map) {
      (json['stats'] as Map).forEach((k, v) {
        if (v is num) statMap[k.toString()] = v.toInt();
      });
    }
    return StorySaveModel(
      storyId: json['storyId']?.toString() ?? '',
      customProtagonistName: json['customProtagonistName'] ?? 'Alex Hunter',
      jerseyNumber: (json['jerseyNumber'] as num?)?.toInt() ?? 9,
      currentChapterId: json['currentChapterId']?.toString(),
      currentNodeKey: json['currentNodeKey'] ?? '',
      stats: statMap,
      flags: List<String>.from(json['flags'] ?? const []),
      completedChapterIds: (json['completedChapterIds'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toList(),
      unlockedChoiceKeys: List<String>.from(json['unlockedChoiceKeys'] ?? const []),
      selectedOutfitName: json['selectedOutfitName'] ?? 'Academy Training Kit',
    );
  }
}

class PlayerProfileModel {
  final String playerId;
  final int diamonds;
  final int tickets;
  final List<StorySaveModel> storySaves;

  PlayerProfileModel({
    required this.playerId,
    required this.diamonds,
    required this.tickets,
    required this.storySaves,
  });

  factory PlayerProfileModel.fromJson(Map<String, dynamic> json) {
    return PlayerProfileModel(
      playerId: json['playerId'] ?? '',
      diamonds: (json['diamonds'] as num?)?.toInt() ?? 60,
      tickets: (json['tickets'] as num?)?.toInt() ?? 5,
      storySaves: (json['storySaves'] as List<dynamic>? ?? [])
          .map((e) => StorySaveModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  StorySaveModel? saveForStory(String storyId) {
    for (final s in storySaves) {
      if (s.storyId == storyId) return s;
    }
    return null;
  }
}
