const mongoose = require('mongoose');

const StatDefinitionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    icon: { type: String, default: 'bolt' },
    initialValue: { type: Number, default: 50 },
    color: { type: String, default: '#10B981' },
  },
  { _id: false }
);

const StorySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    subtitle: { type: String, default: '' },
    synopsis: { type: String, default: '' },
    genre: { type: String, default: 'Football Drama' },
    tags: [{ type: String }],
    coverImage: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    isPublished: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    playCount: { type: Number, default: 0 },
    protagonistConfig: {
      allowCustomName: { type: Boolean, default: true },
      defaultName: { type: String, default: 'Alex Hunter' },
      defaultJerseyNumber: { type: Number, default: 9 },
      position: { type: String, default: 'Striker (ST)' },
      clubName: { type: String, default: 'Northbridge United' },
    },
    statDefinitions: {
      type: [StatDefinitionSchema],
      default: () => [
        { key: 'form', label: 'Match Form', icon: 'sports_soccer', initialValue: 60, color: '#10B981' },
        { key: 'morale', label: 'Morale', icon: 'favorite', initialValue: 65, color: '#3B82F6' },
        { key: 'coachTrust', label: 'Coach Trust', icon: 'shield', initialValue: 50, color: '#F59E0B' },
        { key: 'fanSupport', label: 'Fan Hype', icon: 'star', initialValue: 45, color: '#EC4899' },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Story', StorySchema);
