import mongoose from 'mongoose';

const resumeProfileSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    resumeData: { type: mongoose.Schema.Types.Mixed },
    resumeText: { type: String, trim: true, maxlength: 30000 },
  },
  { timestamps: true },
);

export default mongoose.model('ResumeProfile', resumeProfileSchema);
