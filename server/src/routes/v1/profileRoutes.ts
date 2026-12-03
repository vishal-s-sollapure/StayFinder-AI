import { Router } from 'express';
import { z } from 'zod';
import {
  getOwnProfile,
  patchOwnProfile,
} from '../../controllers/profileController';
import { requireAuth } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validate';

const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(25).optional(),
    preferredCity: z.string().trim().max(60).optional(),
  })
  .strict();

const profileRouter = Router();

profileRouter.use(requireAuth);
profileRouter.get('/', getOwnProfile);
profileRouter.patch('/', validateBody(updateProfileSchema), patchOwnProfile);

export default profileRouter;
