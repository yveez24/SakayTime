const express = require('express');
const {
    getSavedRoutes,
    addSavedRoute,
    removeSavedRoute
} = require('../controllers/savedRoutesController');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
// All Saved Routes endpoints require authentication.
router.use(authMiddleware);
router.get('/', getSavedRoutes);
router.post('/:routeId', addSavedRoute);
router.delete('/:routeId', removeSavedRoute);
module.exports = router;