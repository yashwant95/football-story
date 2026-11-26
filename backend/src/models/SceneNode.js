const mongoose = require('mongoose');

const RelationshipEffectSchema = new mongoose.Schema(
  {
    characterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Character' },
    characterName: { type: String, default: '' },
    delta: { type: Number, default: 0 },
  },
  { _id: false }
);

const ChoiceOptionSchema = new mongoose.Schema(
  {
    choiceId: { type: String, required: true },
    label: { type: String, required: true },
    badge: { type: String, default: '' },
    isPremium: { type: Boolean, default: false },
    diamondCost: { type: Number, default: 0 },
    nextNodeKey: { type: String, default: '' },
    statEffects: { type: mongoose.Schema.Types.Mixed, default: {} },
    relationshipEffects: { type: [RelationshipEffectSchema], default: [] },
    setFlags: { type: [String], default: [] },
    conditionFlag: { type: String, default: '' },
  },
  { _id: false }
);

const OutfitOptionSchema = new mongoose.Schema(
  {
    outfitId: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    isPremium: { type: Boolean, default: false },
    diamondCost: { type: Number, default: 0 },
    statEffects: { type: mongoose.Schema.Types.Mixed, default: {} },
    setFlags: { type: [String], default: [] },
    nextNodeKey: { type: String, default: '' },
  },
  { _id: false }
);

const SceneNodeSchema = new mongoose.Schema(
  {
    storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    nodeKey: { type: String, required: true },
    order: { type: Number, default: 0 },
    type: {
      type: String,
      enum: ['narration', 'dialogue', 'choice', 'outfit_select', 'branch_check', 'chapter_end'],
      default: 'dialogue',
    },
    backgroundId: { type: mongoose.Schema.Types.ObjectId, ref: 'Background', default: null },
    backgroundUrl: { type: String, default: '' },
    speakerCharacterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Character', default: null },
    speakerNameOverride: { type: String, default: '' },
    expression: { type: String, default: 'neutral' },
    characterPosition: {
      type: String,
      enum: ['left', 'center', 'right', 'none'],
      default: 'center',
    },
    secondaryCharacterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Character', default: null },
    secondaryExpression: { type: String, default: 'neutral' },
    text: { type: String, default: '' },
    effect: {
      type: String,
      enum: ['none', 'fade', 'shake', 'flash_goal', 'whistle', 'crowd_roar'],
      default: 'none',
    },
    nextNodeKey: { type: String, default: '' },
    choices: { type: [ChoiceOptionSchema], default: [] },
    outfits: { type: [OutfitOptionSchema], default: [] },
    branchRule: {
      flag: { type: String, default: '' },
      statKey: { type: String, default: '' },
      minValue: { type: Number, default: 0 },
      trueNextNodeKey: { type: String, default: '' },
      falseNextNodeKey: { type: String, default: '' },
    },
    chapterEndConfig: {
      headline: { type: String, default: 'Full Time!' },
      summaryText: { type: String, default: '' },
      bonusDiamonds: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

SceneNodeSchema.index({ chapterId: 1, nodeKey: 1 }, { unique: true });

module.exports = mongoose.model('SceneNode', SceneNodeSchema);
