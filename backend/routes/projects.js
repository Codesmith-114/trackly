const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const { verifyToken, isTeacher } = require('../middleware/auth');

// Create a new project (Teacher only)
router.post('/', verifyToken, isTeacher, async (req, res) => {
    try {
        const { title, description, assigned_students, deadline } = req.body;
        const project = new Project({
            title,
            description,
            teacher: req.user.id,
            assigned_students,
            deadline
        });
        await project.save();
        res.status(201).json(project);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get all projects for the logged in user (Teacher gets their projects, Student gets their assigned projects)
router.get('/', verifyToken, async (req, res) => {
    try {
        let projects;
        if (req.user.role === 'Teacher') {
            projects = await Project.find({ teacher: req.user.id }).populate('assigned_students', 'name email');
        } else {
            projects = await Project.find({ assigned_students: req.user.id }).populate('teacher', 'name email');
        }
        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update project (Teacher only)
router.put('/:id', verifyToken, isTeacher, async (req, res) => {
    try {
        const project = await Project.findOneAndUpdate(
            { _id: req.params.id, teacher: req.user.id },
            req.body,
            { new: true }
        );
        if (!project) return res.status(404).json({ message: 'Project not found' });
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
