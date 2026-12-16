import express from 'express';
import { register, login, refresh, logout } from '../controllers/auth.controller.js';
import { asyncHandler } from '../middleware/async.middleware.js';

const router = express.Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/refresh', asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));

export default router;
