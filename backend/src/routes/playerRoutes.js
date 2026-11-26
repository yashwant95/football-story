const express = require('express');
const PlayerProgress = require('../models/PlayerProgress');
const Story = require('../models/Story');
const Chapter = require('../models/Chapter');

const router = express.Router();

async function getOrCreatePlayer(playerId) {
  let player = await PlayerProgress.findOne({ playerId });
  if (!player) {
    player = await PlayerProgress.create({
      playerId,
      displayName: 'Striker',
      diamonds: 60,
      tickets: 5,
    });
  }
  return player;
}

// GET /api/player/:playerId
router.get('/:playerId', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    res.json({ player });
  } catch (err) {
    next(err);
  }
});

// POST /api/player/:playerId/stories/:storyId/start
router.post('/:playerId/stories/:storyId/start', async (req, res, next) => {
  try {
    const [player, story] = await Promise.all([
      getOrCreatePlayer(req.params.playerId),
      Story.findById(req.params.storyId),
    ]);
    if (!story) return res.status(404).json({ error: 'Story not found' });

    const chapters = await Chapter.find({ storyId: story._id, isPublished: true }).sort({
      chapterNumber: 1,
    });
    const firstChapter = chapters[0];

    let save = player.storySaves.find((s) => String(s.storyId) === String(story._id));
    if (!save) {
      const initialStats = {};
      for (const def of story.statDefinitions || []) {
        initialStats[def.key] = def.initialValue;
      }
      save = {
        storyId: story._id,
        customProtagonistName:
          req.body.customProtagonistName || story.protagonistConfig?.defaultName || 'Alex Hunter',
        jerseyNumber:
          req.body.jerseyNumber || story.protagonistConfig?.defaultJerseyNumber || 9,
        currentChapterId: firstChapter?._id || null,
        currentNodeKey: firstChapter?.startNodeKey || '',
        stats: initialStats,
        relationships: {},
        flags: [],
        completedChapterIds: [],
        unlockedChoiceKeys: [],
        selectedOutfitName: 'Academy Training Kit',
        updatedAt: new Date(),
      };
      player.storySaves.push(save);
      story.playCount = (story.playCount || 0) + 1;
      await story.save();
    } else {
      if (req.body.customProtagonistName) {
        save.customProtagonistName = req.body.customProtagonistName;
      }
      if (req.body.jerseyNumber) {
        save.jerseyNumber = req.body.jerseyNumber;
      }
      save.updatedAt = new Date();
    }

    await player.save();
    const updatedSave = player.storySaves.find((s) => String(s.storyId) === String(story._id));
    res.json({ player, save: updatedSave });
  } catch (err) {
    next(err);
  }
});

// POST /api/player/:playerId/stories/:storyId/progress
router.post('/:playerId/stories/:storyId/progress', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    const save = player.storySaves.find((s) => String(s.storyId) === String(req.params.storyId));
    if (!save) return res.status(404).json({ error: 'Story save not found. Start story first.' });

    const {
      currentChapterId,
      currentNodeKey,
      stats,
      relationships,
      flags,
      selectedOutfitName,
    } = req.body;

    if (currentChapterId !== undefined) save.currentChapterId = currentChapterId;
    if (currentNodeKey !== undefined) save.currentNodeKey = currentNodeKey;
    if (stats !== undefined) save.stats = stats;
    if (relationships !== undefined) save.relationships = relationships;
    if (Array.isArray(flags)) save.flags = Array.from(new Set(flags));
    if (selectedOutfitName) save.selectedOutfitName = selectedOutfitName;
    save.updatedAt = new Date();

    await player.save();
    res.json({ player, save });
  } catch (err) {
    next(err);
  }
});

// POST /api/player/:playerId/stories/:storyId/spend
router.post('/:playerId/stories/:storyId/spend', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    const save = player.storySaves.find((s) => String(s.storyId) === String(req.params.storyId));
    if (!save) return res.status(404).json({ error: 'Story save not found' });

    const { type, amount = 0, unlockKey } = req.body;
    if (type === 'diamonds') {
      if (unlockKey && save.unlockedChoiceKeys.includes(unlockKey)) {
        return res.json({ player, save, alreadyUnlocked: true });
      }
      if (player.diamonds < amount) {
        return res.status(400).json({ error: 'Insufficient diamonds', required: amount, available: player.diamonds });
      }
      player.diamonds -= amount;
      if (unlockKey) save.unlockedChoiceKeys.push(unlockKey);
    } else if (type === 'tickets') {
      if (unlockKey && save.unlockedChoiceKeys.includes(unlockKey)) {
        return res.json({ player, save, alreadyUnlocked: true });
      }
      if (player.tickets < amount) {
        return res.status(400).json({ error: 'Insufficient tickets', required: amount, available: player.tickets });
      }
      player.tickets -= amount;
      if (unlockKey) save.unlockedChoiceKeys.push(unlockKey);
    } else {
      return res.status(400).json({ error: 'Invalid spend type' });
    }

    await player.save();
    res.json({ player, save });
  } catch (err) {
    next(err);
  }
});

// POST /api/player/:playerId/stories/:storyId/complete-chapter
router.post('/:playerId/stories/:storyId/complete-chapter', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    const save = player.storySaves.find((s) => String(s.storyId) === String(req.params.storyId));
    if (!save) return res.status(404).json({ error: 'Story save not found' });

    const { chapterId, rewardDiamonds = 10, bonusDiamonds = 0 } = req.body;
    const alreadyDone = save.completedChapterIds.some((id) => String(id) === String(chapterId));
    let earnedDiamonds = 0;

    if (!alreadyDone && chapterId) {
      save.completedChapterIds.push(chapterId);
      earnedDiamonds = rewardDiamonds + bonusDiamonds;
      player.diamonds += earnedDiamonds;
    }

    save.updatedAt = new Date();
    await player.save();
    res.json({ player, save, earnedDiamonds });
  } catch (err) {
    next(err);
  }
});

// POST /api/player/:playerId/reward
router.post('/:playerId/reward', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    const { diamonds = 0, tickets = 0 } = req.body;
    player.diamonds += Math.max(0, Number(diamonds) || 0);
    player.tickets += Math.max(0, Number(tickets) || 0);
    await player.save();
    res.json({ player });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/player/:playerId/stories/:storyId - reset progress for a story
router.delete('/:playerId/stories/:storyId', async (req, res, next) => {
  try {
    const player = await getOrCreatePlayer(req.params.playerId);
    player.storySaves = player.storySaves.filter(
      (s) => String(s.storyId) !== String(req.params.storyId)
    );
    await player.save();
    res.json({ player });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
