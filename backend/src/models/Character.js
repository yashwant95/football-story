const mongoose = require('mongoose');

const CharacterSchema = new mongoose.Schema(
  {
    storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, default: 'Teammate' },
    club: { type: String, default: '' },
    bio: { type: String, default: '' },
    accentColor: { type: String, default: '#10B981' },
    avatarUrl: { type: String, default: '' },
    expressions: {
      type: Map,
      of: String,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Character', CharacterSchema);
