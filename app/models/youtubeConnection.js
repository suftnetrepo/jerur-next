import mongoose from 'mongoose';
import { Schema } from 'mongoose';

/** One church's authorisation to read captions from its own YouTube channel. */
const YouTubeConnectionSchema = new Schema(
  {
    churchId: { type: Schema.Types.ObjectId, ref: 'Church', required: true, unique: true },
    refreshToken: { type: String, required: true }, // encrypted, see utils/youtubeConfig.js
    channelTitle: { type: String, default: '' },
    connectedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

export default mongoose.models.YouTubeConnection || mongoose.model('YouTubeConnection', YouTubeConnectionSchema);
