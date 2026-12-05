import express from 'express';
import {
    checkAuth,
    haendleLogin,
    haendleSingup,
    updateProfile
} from "../controllers/userControllers.js";

import { protectRoute } from '../middleware/auth.js';

const userRouter = express.Router();

userRouter.post('/signup', haendleSingup);
userRouter.post('/login', haendleLogin);
userRouter.put('/profile', protectRoute, updateProfile);
userRouter.get('/check', protectRoute, checkAuth);

export default userRouter;
