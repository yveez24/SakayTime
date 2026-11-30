const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');
const staffController = require('../controllers/staffController');
const router = express.Router();
// Staff endpoints
router.get('/assignments', authMiddleware, authorizeRoles('staff'), staffController.getAssignedRoutes);
router.get('/schedules', authMiddleware, authorizeRoles('staff'), staffController.getAssignedSchedules);
router.post('/trip-updates', authMiddleware, authorizeRoles('staff'), staffController.createTripUpdate);
// Admin endpoints
router.get('/admin/assignments', authMiddleware, authorizeRoles('admin'), staffController.getAssignments);
router.post('/admin/assignments', authMiddleware, authorizeRoles('admin'), staffController.createAssignment);
router.delete('/admin/assignments/:id', authMiddleware, authorizeRoles('admin'), staffController.deleteAssignment);
router.get('/admin/trip-updates', authMiddleware, authorizeRoles('admin'), staffController.getTripUpdates);
module.exports = router;
