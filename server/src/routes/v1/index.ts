import { Router } from 'express';
import healthRouter from '../healthRoutes';
import destinationRouter from './destinationRoutes';
import propertyRouter from './propertyRoutes';

const v1Router = Router();

v1Router.use('/health', healthRouter);
v1Router.use('/properties', propertyRouter);
v1Router.use('/destinations', destinationRouter);

export default v1Router;
