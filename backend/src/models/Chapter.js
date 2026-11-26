const mongoose = require('mongoose');

const ChapterSchema = new mongoose.Schema(
  {
    storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
    chapterNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    ticketCost: { type: Number, default: 1, min: 0 },
    rewardDiamonds: { type: Number, default: 10, min: 0 },
    isPublished: { type: Boolean, default: true },
    startNodeKey: { type: String, default: '' },
  },
  { timestamps: true }
);

ChapterSchema.index({ storyId: 1, chapterNumber: 1 });

module.exports = mongoose.model('Chapter', ChapterSchema);
