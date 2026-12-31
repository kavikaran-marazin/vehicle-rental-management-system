import express from 'express';
import * as controller from './booking.controller.js';
import authenticate from '../../middleware/authenticate.js';
import authorizeRoles from '../../middleware/authorizeRoles.js';

const router = express.Router();
router.use(authenticate);

router.post('/', authorizeRoles('customer'), controller.create);
router.get('/', authorizeRoles('admin', 'staff'), controller.all);
router.get('/my', authorizeRoles('customer'), controller.mine); 
router.get('/:id', controller.one);
router.patch('/:id/items/:itemId/status', authorizeRoles('admin', 'staff'), controller.itemStatus);
router.post('/:id/cancel', authorizeRoles('customer', 'admin', 'staff'), controller.cancel);
router.patch('/:id/items/:itemId', authorizeRoles('customer'), controller.editDates);
router.delete('/:id', authorizeRoles('customer', 'admin'), controller.remove);

export default router;