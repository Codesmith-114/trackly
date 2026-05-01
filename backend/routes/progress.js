const express = require('express');
const router = express.Router();
const ProgressLog = require('../models/ProgressLog');
const Project = require('../models/Project');
const { verifyToken, isTeacher } = require('../middleware/auth');

// Get all progress logs for a project
router.get('/project/:projectId', verifyToken, async (req, res) => {
    try {
        const logs = await ProgressLog.find({ project_id: req.params.projectId })
            .populate('student_id', 'name email')
            .populate('task_id', 'title')
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get recent activity across ALL projects for the logged-in teacher
router.get('/recent', verifyToken, isTeacher, async (req, res) => {
    try {
        const projects = await Project.find({ teacher: req.user.id }).select('_id');
        const projectIds = projects.map(p => p._id);

        const logs = await ProgressLog.find({ project_id: { $in: projectIds } })
            .populate('student_id', 'name email')
            .populate('task_id', 'title')
            .populate('project_id', 'title')
            .sort({ createdAt: -1 })
            .limit(30);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get a student's own progress history
router.get('/my-history', verifyToken, async (req, res) => {
    try {
        const logs = await ProgressLog.find({ student_id: req.user.id })
            .populate('task_id', 'title')
            .populate('project_id', 'title')
            .sort({ createdAt: -1 })
            .limit(20);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
