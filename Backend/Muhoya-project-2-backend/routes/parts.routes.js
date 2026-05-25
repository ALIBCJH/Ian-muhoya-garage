const express = require('express');
const router = express.Router();
const {
  getParts,
  getPart,
  createPart,
  updatePart,
  deletePart,
  getLowStockParts,
  getStockInventory,
} = require('../controllers/partsController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { partValidation, commonValidation } = require('../middleware/validators');
const validate = require('../middleware/validate');

// All routes require authentication
router.use(authenticateToken);

router.get('/', commonValidation.pagination, validate, getParts);
router.get('/alerts/low-stock', getLowStockParts);
router.get('/inventory/stock', getStockInventory); // Stock view for users/mechanics
router.get('/:id', commonValidation.idParam, validate, getPart);

// All authenticated users can create parts
router.post(
  '/',
  partValidation.create,
  validate,
  createPart
);

router.put(
  '/:id',
  authorizeRoles('admin', 'mechanic'),
  partValidation.update,
  validate,
  updatePart
);

// REMOVED: PATCH /:id/stock endpoint
// Stock updates should only happen through batch operations
// Use POST /api/parts to add stock (creates batch) or service operations to deduct stock

// Admin only
router.delete(
  '/:id',
  authorizeRoles('admin'),
  commonValidation.idParam,
  validate,
  deletePart
);

module.exports = router;
