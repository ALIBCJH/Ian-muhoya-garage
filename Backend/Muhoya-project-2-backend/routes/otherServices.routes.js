const express = require('express');
const router = express.Router();
const {
    getOtherServices,
    getOtherService,
    createOtherService,
    updateOtherService,
    deleteOtherService,
    getOtherServicesStats
} = require('../controllers/otherServicesController');

// No authentication required - anyone can access these routes
// as per user requirement: "anyone can fill this section, there is no restriction"

// Get statistics
router.get('/stats/summary', getOtherServicesStats);

// CRUD operations
router.get('/', getOtherServices);
router.get('/:id', getOtherService);
router.post('/', createOtherService);
router.put('/:id', updateOtherService);
router.delete('/:id', deleteOtherService);

module.exports = router;
