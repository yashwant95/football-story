const express = require('express');
const Chapter = require('../models/Chapter');
const SceneNode = require('../models/SceneNode');
const Story = require('../models/Story');
const Character = require('../models/Character');
const Background = require('../models/Background');

const router = express.Router();

// GET /api/stories/:storyId/chapters
router.get('/stories/:storyId/chapters', async (req, res, next) => {
  try {
    const chapters = await Chapter.find({ storyId: req.params.storyId })
      .sort({ chapterNumber: 1 })
      .lean();
    res.json({ chapters });
  } catch (err) {
    next(err);
  }
});

// POST /api/stories/:storyId/chapters
router.post('/stories/:storyId/chapters', async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.storyId);
    if (!story) return res.status(404).json({ error: 'Story not found' });

    const existingCount = await Chapter.countDocuments({ storyId: story._id });
    const chapterNumber = req.body.chapterNumber || existingCount + 1;
    const chapter = await Chapter.create({
      ...req.body,
      storyId: story._id,
      chapterNumber,
    });

    // Create a default starter narration node if requested or empty
    if (req.body.createStarterNode !== false) {
      const startKey = `ch${chapterNumber}_n1`;
      await SceneNode.create({
        storyId: story._id,
        chapterId: chapter._id,
        nodeKey: startKey,
        order: 1,
        type: 'narration',
        text: `Chapter ${chapterNumber}: ${chapter.title} begins...`,
        nextNodeKey: '',
      });
      chapter.startNodeKey = startKey;
      await chapter.save();
    }

    res.status(201).json({ chapter });
  } catch (err) {
    next(err);
  }
});

// PUT /api/chapters/:id
router.put('/chapters/:id', async (req, res, next) => {
  try {
    const chapter = await Chapter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });
    res.json({ chapter });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/chapters/:id
router.delete('/chapters/:id', async (req, res, next) => {
  try {
    const chapter = await Chapter.findByIdAndDelete(req.params.id);
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });
    await SceneNode.deleteMany({ chapterId: chapter._id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/chapters/:chapterId/play
// Full payload needed by Flutter Visual Novel engine & Admin Live Preview
router.get('/chapters/:chapterId/play', async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId).lean();
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    const [story, nodes, characters, backgrounds] = await Promise.all([
      Story.findById(chapter.storyId).lean(),
      SceneNode.find({ chapterId: chapter._id }).sort({ order: 1, createdAt: 1 }).lean(),
      Character.find({ storyId: chapter.storyId }).lean(),
      Background.find({ $or: [{ storyId: chapter.storyId }, { storyId: null }] }).lean(),
    ]);

    res.json({
      story,
      chapter,
      nodes,
      characters,
      backgrounds,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/chapters/:chapterId/nodes
router.get('/chapters/:chapterId/nodes', async (req, res, next) => {
  try {
    const nodes = await SceneNode.find({ chapterId: req.params.chapterId })
      .sort({ order: 1, createdAt: 1 })
      .lean();
    res.json({ nodes });
  } catch (err) {
    next(err);
  }
});

// POST /api/chapters/:chapterId/nodes
router.post('/chapters/:chapterId/nodes', async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    const existingCount = await SceneNode.countDocuments({ chapterId: chapter._id });
    const nodeKey =
      req.body.nodeKey || `ch${chapter.chapterNumber}_n${existingCount + 1}_${Date.now().toString().slice(-3)}`;

    const node = await SceneNode.create({
      ...req.body,
      storyId: chapter.storyId,
      chapterId: chapter._id,
      nodeKey,
      order: req.body.order ?? existingCount + 1,
    });

    if (!chapter.startNodeKey) {
      chapter.startNodeKey = node.nodeKey;
      await chapter.save();
    }

    res.status(201).json({ node });
  } catch (err) {
    next(err);
  }
});

// PUT /api/nodes/:id
router.put('/nodes/:id', async (req, res, next) => {
  try {
    const node = await SceneNode.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!node) return res.status(404).json({ error: 'SceneNode not found' });
    res.json({ node });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/nodes/:id
router.delete('/nodes/:id', async (req, res, next) => {
  try {
    const node = await SceneNode.findByIdAndDelete(req.params.id);
    if (!node) return res.status(404).json({ error: 'SceneNode not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// PUT /api/chapters/:chapterId/nodes/bulk - reorder & save node graph
router.put('/chapters/:chapterId/nodes/bulk', async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    const { nodes = [], startNodeKey } = req.body;
    const ops = nodes.map((n, index) => ({
      updateOne: {
        filter: { _id: n._id, chapterId: chapter._id },
        update: {
          $set: {
            order: n.order ?? index + 1,
            nextNodeKey: n.nextNodeKey ?? '',
            choices: n.choices ?? [],
            outfits: n.outfits ?? [],
            branchRule: n.branchRule ?? {},
          },
        },
      },
    }));

    if (ops.length > 0) {
      await SceneNode.bulkWrite(ops);
    }
    if (startNodeKey) {
      chapter.startNodeKey = startNodeKey;
      await chapter.save();
    }

    const updated = await SceneNode.find({ chapterId: chapter._id }).sort({ order: 1 }).lean();
    res.json({ nodes: updated, chapter });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
