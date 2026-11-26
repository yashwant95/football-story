const express = require('express');
const Story = require('../models/Story');
const Chapter = require('../models/Chapter');
const Character = require('../models/Character');
const Background = require('../models/Background');
const SceneNode = require('../models/SceneNode');
const { seedFootballStories } = require('../seed/seedData');

const router = express.Router();

function slugify(text) {
  return String(text || 'story')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `story-${Date.now()}`;
}

// GET /api/stories
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.published === 'true') {
      filter.isPublished = true;
    }
    if (req.query.genre && req.query.genre !== 'All') {
      filter.genre = req.query.genre;
    }
    const stories = await Story.find(filter).sort({ isFeatured: -1, updatedAt: -1 }).lean();

    const storyIds = stories.map((s) => s._id);
    const chapterAgg = await Chapter.aggregate([
      {
        $match: {
          storyId: { $in: storyIds },
          ...(req.query.published === 'true' ? { isPublished: true } : {}),
        },
      },
      { $group: { _id: '$storyId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(chapterAgg.map((a) => [String(a._id), a.count]));

    const enriched = stories.map((s) => ({
      ...s,
      chapterCount: countMap.get(String(s._id)) || 0,
    }));
    res.json({ stories: enriched });
  } catch (err) {
    next(err);
  }
});

// POST /api/stories/reseed - reset or seed football demo stories
router.post('/reseed', async (req, res, next) => {
  try {
    const force = req.body?.force === true;
    const result = await seedFootballStories({ force });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

// GET /api/stories/:id
router.get('/:id', async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id).lean();
    if (!story) return res.status(404).json({ error: 'Story not found' });

    const chapterFilter = { storyId: story._id };
    if (req.query.published === 'true') {
      chapterFilter.isPublished = true;
    }

    const [chapters, characters, backgrounds] = await Promise.all([
      Chapter.find(chapterFilter).sort({ chapterNumber: 1 }).lean(),
      Character.find({ storyId: story._id }).sort({ createdAt: 1 }).lean(),
      Background.find({ $or: [{ storyId: story._id }, { storyId: null }] })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    res.json({ story, chapters, characters, backgrounds });
  } catch (err) {
    next(err);
  }
});

// POST /api/stories
router.post('/', async (req, res, next) => {
  try {
    const body = { ...req.body };
    let baseSlug = slugify(body.slug || body.title);
    const existing = await Story.findOne({ slug: baseSlug });
    if (existing) {
      baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }
    body.slug = baseSlug;
    const story = await Story.create(body);
    res.status(201).json({ story });
  } catch (err) {
    next(err);
  }
});

// PUT /api/stories/:id
router.put('/:id', async (req, res, next) => {
  try {
    const story = await Story.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!story) return res.status(404).json({ error: 'Story not found' });
    res.json({ story });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/stories/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const story = await Story.findByIdAndDelete(req.params.id);
    if (!story) return res.status(404).json({ error: 'Story not found' });
    await Promise.all([
      Chapter.deleteMany({ storyId: story._id }),
      Character.deleteMany({ storyId: story._id }),
      Background.deleteMany({ storyId: story._id }),
      SceneNode.deleteMany({ storyId: story._id }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
