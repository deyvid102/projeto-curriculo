import { Router } from 'express';
import {
  deleteAdaptation,
  getAdaptation,
  getProfile,
  history,
  listProfiles,
  saveProfile,
  tailor,
} from '../controllers/resumeController.js';

const router = Router();

router.post('/tailor', tailor);
router.get('/history', history);
router.get('/profiles', listProfiles);
router.post('/profiles', saveProfile);
router.get('/profiles/:id', getProfile);
router.get('/:id', getAdaptation);
router.delete('/:id', deleteAdaptation);

export default router;
