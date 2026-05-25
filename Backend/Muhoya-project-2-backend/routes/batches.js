const express = require('express');
const router = express.Router();
const {
    getPartBatches,
    getAllBatches,
    getBatch,
    createBatch,
    updateBatch,
    deleteBatch,
    getPartInventorySummary,
    previewBatchUsage,
    getUnpaidCreditBatches
} = require('../controllers/batchesController');

// All batches
router.get('/', getAllBatches);

// Unpaid credit batches — must be before /:id
router.get('/unpaid-credit', getUnpaidCreditBatches);

// Part-specific batch routes (must come before /:id to avoid conflicts)
// IMPORTANT: More specific routes (with /preview) must come BEFORE less specific routes
router.post('/parts/:partId/batches/preview', previewBatchUsage); // Must be first!
router.get('/parts/:partId/inventory-summary', getPartInventorySummary);
router.get('/parts/:partId/batches', getPartBatches);
router.post('/parts/:partId/batches', createBatch);

// Single batch operations
router.get('/:id', getBatch);
router.put('/:id', updateBatch);
router.delete('/:id', deleteBatch);

module.exports = router;
