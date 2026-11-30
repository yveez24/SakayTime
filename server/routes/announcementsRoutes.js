const express = require('express');
const {
    getAnnouncements,
    getAdminAnnouncements,
    createAnnouncement,
    updateAnnouncement,
    deactivateAnnouncement
} = require('../controllers/announcementsController');
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');
const router = express.Router();
// Public: published announcements only
router.get('/', getAnnouncements);
// Admin-only announcement management
router.get('/admin', authMiddleware, authorizeRoles('admin'), getAdminAnnouncements);
router.post('/', authMiddleware, authorizeRoles('admin'), createAnnouncement);
router.put('/:id', authMiddleware, authorizeRoles('admin'), updateAnnouncement);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), deactivateAnnouncement);
module.exports = router;
