import mongoose from 'mongoose';
import JobDescription from '../models/JobDescription.js';
import ResumeAdaptation from '../models/ResumeAdaptation.js';
import ResumeProfile from '../models/ResumeProfile.js';
import { tailorResume } from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatResumeData, normalizeResumeData } from '../utils/resumeData.js';

const validateText = (value, field, maxLength) => {
  if (typeof value !== 'string' || !value.trim()) {
    const error = new Error(`${field} é obrigatório.`);
    error.statusCode = 400;
    throw error;
  }
  if (value.trim().length > maxLength) {
    const error = new Error(`${field} excede o limite de ${maxLength} caracteres.`);
    error.statusCode = 400;
    throw error;
  }
  return value.trim();
};

const validateId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error('Identificador inválido.');
    error.statusCode = 400;
    throw error;
  }
};

export const tailor = asyncHandler(async (req, res) => {
  const resumeData = normalizeResumeData(req.body.resumeData);
  const resumeText = formatResumeData(resumeData);
  const description = validateText(req.body.job?.description, 'A descrição da vaga', 20000);
  const job = {
    title: typeof req.body.job?.title === 'string' ? req.body.job.title.trim().slice(0, 160) : '',
    company: typeof req.body.job?.company === 'string' ? req.body.job.company.trim().slice(0, 160) : '',
    description,
  };

  const result = await tailorResume({ megaResume: resumeText, job });
  const [adaptation] = await Promise.all([
    ResumeAdaptation.create({ originalResume: resumeText, job, ...result }),
    JobDescription.create(job),
  ]);
  res.status(201).json(adaptation);
});

export const history = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const adaptations = await ResumeAdaptation.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('job.title job.company matchScore adaptationScore createdAt');
  res.json(adaptations);
});

export const getAdaptation = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const adaptation = await ResumeAdaptation.findById(req.params.id);
  if (!adaptation) {
    const error = new Error('Adaptação não encontrada.');
    error.statusCode = 404;
    throw error;
  }
  res.json(adaptation);
});

export const deleteAdaptation = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const adaptation = await ResumeAdaptation.findByIdAndDelete(req.params.id);
  if (!adaptation) {
    const error = new Error('Adaptação não encontrada.');
    error.statusCode = 404;
    throw error;
  }
  res.status(204).end();
});

export const listProfiles = asyncHandler(async (req, res) => {
  const profiles = await ResumeProfile.find().sort({ updatedAt: -1 }).select('name createdAt updatedAt');
  res.json(profiles);
});

export const saveProfile = asyncHandler(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
  const profileData = req.body.resumeData
    ? { resumeData: normalizeResumeData(req.body.resumeData) }
    : { resumeText: validateText(req.body.resumeText, 'O currículo', 30000) };
  if (profileData.resumeData) formatResumeData(profileData.resumeData);
  const profile = await ResumeProfile.create({ name, ...profileData });
  res.status(201).json(profile);
});

export const getProfile = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const profile = await ResumeProfile.findById(req.params.id);
  if (!profile) {
    const error = new Error('Currículo salvo não encontrado.');
    error.statusCode = 404;
    throw error;
  }
  res.json(profile);
});
