
const express = require('express');
const authRoutes = require('./authRoutes');
const transportationRoutes = require('./transportationRoutes');
const announcementsRoutes = require('./announcementsRoutes');
const staffRoutes = require('./staffRoutes');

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

// Staff and staff-management routes
router.use('/staff', staffRoutes);

module.exports = router;
