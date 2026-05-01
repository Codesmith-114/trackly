const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const { verifyToken, isTeacher } = require('../middleware/auth');

// Create announcement (Teacher only)
router.post('/', verifyToken, isTeacher, async (req, res) => {
    try {
        const { title, content } = req.body;
        const announcement = new Announcement({
            teacher_id: req.user.id,
            title,
            content
        });
        await announcement.save();
        res.status(201).json(announcement);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get all announcements
router.get('/', verifyToken, async (req, res) => {
    try {
        const announcements = await Announcement.find().sort({ createdAt: -1 }).populate('teacher_id', 'name email');
        res.json(announcements);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
