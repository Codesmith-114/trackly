const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const { verifyToken, isTeacher } = require('../middleware/auth');

// Create assignment (Teacher only)
router.post('/', verifyToken, isTeacher, async (req, res) => {
    try {
        const { title, description, assigned_students, due_date, project_id, max_marks } = req.body;
        const assignment = new Assignment({
            title,
            description,
            teacher_id: req.user.id,
            assigned_students,
            due_date,
            project_id: project_id || null,
            max_marks
        });
        await assignment.save();
        res.status(201).json(assignment);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get all assignments (Teacher sees their own, Student sees assigned to them)
router.get('/', verifyToken, async (req, res) => {
    try {
        let assignments;
        if (req.user.role === 'Teacher') {
            assignments = await Assignment.find({ teacher_id: req.user.id })
                .populate('assigned_students', 'name email')
                .populate('project_id', 'title')
                .sort({ due_date: 1 });
        } else {
            assignments = await Assignment.find({ assigned_students: req.user.id })
                .populate('teacher_id', 'name email')
                .populate('project_id', 'title')
                .sort({ due_date: 1 });
        }
        res.json(assignments);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Delete assignment (Teacher only)
router.delete('/:id', verifyToken, isTeacher, async (req, res) => {
    try {
        await Assignment.findOneAndDelete({ _id: req.params.id, teacher_id: req.user.id });
        res.json({ message: 'Assignment deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
