import express from 'express';
import * as dragonController from '../controllers/dragonController';
import { authenticate } from '../../../middleware/auth';
import { dragonCreateValidation, uuidValidation } from '../../../middleware/validator';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/', dragonCreateValidation, dragonController.createDragon);
router.get('/', dragonController.getMyDragons);
router.get('/active', dragonController.getActiveDragon);
router.get('/:id', uuidValidation, dragonController.getDragon);
router.put('/:id', uuidValidation, dragonController.updateDragon);
router.delete('/:id', uuidValidation, dragonController.deleteDragon);
router.post('/:id/activate', uuidValidation, dragonController.activateDragon);

export default router;
