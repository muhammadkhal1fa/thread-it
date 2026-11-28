import { Router } from 'express';
import * as communityController from './community.controller.js';

const router = Router();

router.post('/', communityController.create);
router.get('/:id', communityController.getById);
router.patch('/:id', communityController.update);
router.put('/:id', communityController.update);
router.delete('/:id', communityController.remove);

export default router;