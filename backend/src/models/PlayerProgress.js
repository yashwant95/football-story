const mongoose = require('mongoose');

const StorySaveSchema = new mongoose.Schema(
  {
    storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true },
    customProtagonistName: { type: String, default: 'Alex Hunter' },
    jerseyNumber: { type: Number, default: 9 },
    currentChapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    currentNodeKey: { type: String, default: '' },
    stats: { type: mongoose.Schema.Types.Mixed, default: {} },
    relationships: { type: mongoose.Schema.Types.Mixed, default: {} },
    flags: { type: [String], default: [] },
    completedChapterIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chapter' }],
    unlockedChoiceKeys: { type: [String], default: [] },
    selectedOutfitName: { type: String, default: 'Academy Training Kit' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const PlayerProgressSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, default: 'Striker' },
    diamonds: { type: Number, default: 60 },
    tickets: { type: Number, default: 5 },
    lastTicketRefillAt: { type: Date, default: Date.now },
    storySaves: { type: [StorySaveSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlayerProgress', PlayerProgressSchema);
