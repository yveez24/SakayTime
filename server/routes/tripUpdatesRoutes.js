const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');
const tripUpdatesController = require('../controllers/tripUpdatesController');
const router = express.Router();
router.get('/', authMiddleware, authorizeRoles('admin'), tripUpdatesController.getTripUpdates);
router.post('/', authMiddleware, authorizeRoles('admin'), tripUpdatesController.createTripUpdate);
module.exports = router;
