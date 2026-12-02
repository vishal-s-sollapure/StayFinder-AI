import { Router } from 'express';
import { getDestinations } from '../../controllers/destinationController';

const destinationRouter = Router();

destinationRouter.get('/', getDestinations);

export default destinationRouter;
