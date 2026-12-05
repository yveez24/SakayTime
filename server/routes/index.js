
const express = require('express');
const authRoutes = require('./authRoutes');
const transportationRoutes = require('./transportationRoutes');
const announcementsRoutes = require('./announcementsRoutes');
const tripUpdatesRoutes = require('./tripUpdatesRoutes');
const savedRoutesRoutes = require('./savedRoutesRoutes');

const router = express.Router();

// API health check
router.get('/test', (req, res) => {
    res.json({
        success: true,
        message: 'SakayTime API is running!'
    });
});

// Authentication routes
router.use('/auth', authRoutes);

// Transportation routes
router.use('/transportation', transportationRoutes);

// Announcements routes
router.use('/announcements', announcementsRoutes);

// Administrator-managed trip updates
router.use('/trip-updates', tripUpdatesRoutes);

// Authenticated commuter Saved Routes
router.use('/saved-routes', savedRoutesRoutes);

module.exports = router;
