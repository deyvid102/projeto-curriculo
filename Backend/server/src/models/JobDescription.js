import mongoose from 'mongoose';

const jobDescriptionSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 160 },
    company: { type: String, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 20000 },
  },
  { timestamps: true },
);

export default mongoose.model('JobDescription', jobDescriptionSchema);
