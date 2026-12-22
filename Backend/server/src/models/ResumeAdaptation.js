import mongoose from 'mongoose';

const resumeAdaptationSchema = new mongoose.Schema(
  {
    originalResume: { type: String, required: true, maxlength: 30000 },
    job: {
      title: { type: String, default: '' },
      company: { type: String, default: '' },
      description: { type: String, required: true, maxlength: 20000 },
    },
    adaptedResume: { type: String, required: true, maxlength: 30000 },
    matchScore: { type: Number, required: true, min: 0, max: 100 },
    adaptationScore: { type: Number, required: true, default: 0, min: 0, max: 10 },
    matchedKeywords: [{ type: String, trim: true }],
    missingKeywords: [{ type: String, trim: true }],
    tailoringNotes: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

resumeAdaptationSchema.index({ createdAt: -1 });

export default mongoose.model('ResumeAdaptation', resumeAdaptationSchema);
