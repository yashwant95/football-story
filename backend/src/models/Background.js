const mongoose = require('mongoose');

const BackgroundSchema = new mongoose.Schema(
  {
    storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', default: null, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'stadium' },
    imageUrl: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Background', BackgroundSchema);
