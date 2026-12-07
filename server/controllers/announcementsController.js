const db = require('../config/database');
const getAnnouncements = (req, res) => {
    db.all(
        `SELECT * FROM announcements
         WHERE status = 'published'
         ORDER BY created_at DESC, id DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, data: rows });
        }
    );
};
const getAdminAnnouncements = (req, res) => {
    db.all(
        `SELECT * FROM announcements ORDER BY created_at DESC, id DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, data: rows });
        }
    );
};
const createAnnouncement = (req, res) => {
    const { title, message, route_id = null, terminal_id = null, status = 'draft' } = req.body;
    const createdBy = req.user?.id ?? req.user?.userId;
    if (!title?.trim() || !message?.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Title and message are required.'
        });
    }
    if (!['draft', 'published'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status must be draft or published.'
        });
    }
    if (!createdBy) {
        return res.status(401).json({ success: false, message: 'User identity is missing.' });
    }
    db.run(
        `INSERT INTO announcements
         (title, message, route_id, terminal_id, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [title.trim(), message.trim(), route_id || null, terminal_id || null, status, createdBy],
        function (err) {
            if (err) return res.status(400).json({ success: false, message: err.message });
            res.status(201).json({
                success: true,
                message: 'Announcement created successfully.',
                data: { id: this.lastID }
            });
        }
    );
};
const updateAnnouncement = (req, res) => {
    const { title, message, route_id = null, terminal_id = null, status } = req.body;
    if (!title?.trim() || !message?.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Title and message are required.'
        });
    }
    if (!['draft', 'published'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status must be draft or published.'
        });
    }
    db.run(
        `UPDATE announcements
         SET title = ?, message = ?, route_id = ?, terminal_id = ?, status = ?
         WHERE id = ? AND status != 'inactive'`,
        [title.trim(), message.trim(), route_id || null, terminal_id || null, status, req.params.id],
        function (err) {
            if (err) return res.status(400).json({ success: false, message: err.message });
            if (!this.changes) {
                return res.status(404).json({ success: false, message: 'Announcement not found.' });
            }
            res.json({ success: true, message: 'Announcement updated successfully.' });
        }
    );
};
const deactivateAnnouncement = (req, res) => {
    db.run(
        `UPDATE announcements SET status = 'inactive' WHERE id = ? AND status != 'inactive'`,
        [req.params.id],
        function (err) {
            if (err) return res.status(500).json({ success: false, message: err.message });
            if (!this.changes) {
                return res.status(404).json({ success: false, message: 'Announcement not found.' });
            }
            res.json({ success: true, message: 'Announcement deactivated successfully.' });
        }
    );
};
module.exports = {
    getAnnouncements,
    getAdminAnnouncements,
    createAnnouncement,
    updateAnnouncement,
    deactivateAnnouncement
};
