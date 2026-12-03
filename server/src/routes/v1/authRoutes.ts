import { Router } from 'express';
import { z } from 'zod';
import {
  getCurrentSession,
  loginUser,
  logoutUser,
  refreshAuthSession,
  registerUser,
} from '../../controllers/authController';
import { requireAuth } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validate';

const registerSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password must be 128 characters or fewer.'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100),
  preferredCity: z.string().trim().max(60).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  password: z.string().min(1, 'Password is required.').max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().trim().min(1, 'Refresh token is required.'),
});

const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), registerUser);
authRouter.post('/login', validateBody(loginSchema), loginUser);
authRouter.post('/refresh', validateBody(refreshSchema), refreshAuthSession);
authRouter.post('/logout', logoutUser);
authRouter.get('/me', requireAuth, getCurrentSession);

export default authRouter;
