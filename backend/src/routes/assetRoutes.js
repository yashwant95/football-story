const express = require('express');
const Character = require('../models/Character');
const Background = require('../models/Background');

const router = express.Router();

// Characters
router.get('/stories/:storyId/characters', async (req, res, next) => {
  try {
    const characters = await Character.find({ storyId: req.params.storyId })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ characters });
  } catch (err) {
    next(err);
  }
});

router.post('/characters', async (req, res, next) => {
  try {
    const character = await Character.create(req.body);
    res.status(201).json({ character });
  } catch (err) {
    next(err);
  }
});

router.put('/characters/:id', async (req, res, next) => {
  try {
    const character = await Character.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!character) return res.status(404).json({ error: 'Character not found' });
    res.json({ character });
  } catch (err) {
    next(err);
  }
});

router.delete('/characters/:id', async (req, res, next) => {
  try {
    const character = await Character.findByIdAndDelete(req.params.id);
    if (!character) return res.status(404).json({ error: 'Character not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Backgrounds
router.get('/backgrounds', async (req, res, next) => {
  try {
    const filter = req.query.storyId
      ? { $or: [{ storyId: req.query.storyId }, { storyId: null }] }
      : {};
    const backgrounds = await Background.find(filter).sort({ createdAt: 1 }).lean();
    res.json({ backgrounds });
  } catch (err) {
    next(err);
  }
});

router.post('/backgrounds', async (req, res, next) => {
  try {
    const background = await Background.create(req.body);
    res.status(201).json({ background });
  } catch (err) {
    next(err);
  }
});

router.delete('/backgrounds/:id', async (req, res, next) => {
  try {
    const background = await Background.findByIdAndDelete(req.params.id);
    if (!background) return res.status(404).json({ error: 'Background not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
