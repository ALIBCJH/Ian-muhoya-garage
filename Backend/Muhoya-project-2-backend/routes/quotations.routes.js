const express = require('express');
const router = express.Router();
const {
  getQuotations,
  getQuotation,
  createQuotation,
  updateQuotation,
  deleteQuotation,
} = require('../controllers/quotationsController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { commonValidation } = require('../middleware/validators');
const validate = require('../middleware/validate');

router.use(authenticateToken);

router.get('/', commonValidation.pagination, validate, getQuotations);
router.get('/:id', commonValidation.idParam, validate, getQuotation);

router.post('/', authorizeRoles('admin', 'receptionist'), createQuotation);
router.put('/:id', authorizeRoles('admin', 'receptionist'), commonValidation.idParam, validate, updateQuotation);

router.delete('/:id', authorizeRoles('admin'), commonValidation.idParam, validate, deleteQuotation);

module.exports = router;
