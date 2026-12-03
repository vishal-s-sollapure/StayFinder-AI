import { Router } from 'express';
import healthRouter from '../healthRoutes';
import assistantRouter from './assistantRoutes';
import authRouter from './authRoutes';
import bookingRouter from './bookingRoutes';
import destinationRouter from './destinationRoutes';
import profileRouter from './profileRoutes';
import propertyRouter from './propertyRoutes';
import wishlistRouter from './wishlistRoutes';

const v1Router = Router();

v1Router.use('/health', healthRouter);
v1Router.use('/auth', authRouter);
v1Router.use('/profile', profileRouter);
v1Router.use('/bookings', bookingRouter);
v1Router.use('/destinations', destinationRouter);
v1Router.use('/properties', propertyRouter);
v1Router.use('/wishlist', wishlistRouter);
v1Router.use('/assistant', assistantRouter);

export default v1Router;
