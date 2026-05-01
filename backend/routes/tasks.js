const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const ProgressLog = require('../models/ProgressLog');
const { verifyToken, isTeacher, isStudent } = require('../middleware/auth');

// Create a new task (Teacher only)
router.post('/', verifyToken, isTeacher, async (req, res) => {
    try {
        const { project_id, title, description, deadline, assigned_to } = req.body;
        const task = new Task({ project_id, title, description, deadline, assigned_to });
        await task.save();
        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get tasks for a project
router.get('/project/:projectId', verifyToken, async (req, res) => {
    try {
        const tasks = await Task.find({ project_id: req.params.projectId }).populate('assigned_to', 'name email');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get tasks for the logged in student
router.get('/my-tasks', verifyToken, isStudent, async (req, res) => {
    try {
        const tasks = await Task.find({ assigned_to: req.user.id }).populate('project_id', 'title');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update task progress with exact percentage + note (Student only)
router.put('/:id/progress', verifyToken, isStudent, async (req, res) => {
    try {
        const { status, progress_percentage, note } = req.body;

        const oldTask = await Task.findOne({ _id: req.params.id, assigned_to: req.user.id });
        if (!oldTask) return res.status(404).json({ message: 'Task not found' });

        const previousPct = oldTask.progress_percentage;

        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, assigned_to: req.user.id },
            { status, progress_percentage },
            { new: true }
        );

        // Create progress log entry
        await ProgressLog.create({
            project_id: task.project_id,
            task_id: task._id,
            student_id: req.user.id,
            progress_percentage,
            previous_percentage: previousPct,
            note: note || ''
        });

        // Recompute and update project overall_progress
        const allTasks = await Task.find({ project_id: task.project_id });
        const avg = allTasks.length > 0
            ? allTasks.reduce((acc, t) => acc + t.progress_percentage, 0) / allTasks.length
            : 0;

        // Auto-set project status based on progress
        let projectStatus = 'Pending';
        if (avg >= 100) projectStatus = 'Completed';
        else if (avg > 0) projectStatus = 'In Progress';

        await Project.findByIdAndUpdate(task.project_id, {
            overall_progress: Math.round(avg),
            status: projectStatus
        });

        res.json({ task, avg_progress: Math.round(avg) });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Toggle task complete / incomplete (Student only)
router.patch('/:id/toggle', verifyToken, isStudent, async (req, res) => {
    try {
        const task = await Task.findOne({ _id: req.params.id, assigned_to: req.user.id });
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const previousPct = task.progress_percentage;
        const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
        const newPct    = newStatus === 'Completed' ? 100 : 0;

        task.status = newStatus;
        task.progress_percentage = newPct;
        await task.save();

        // Recompute project progress: completed tasks / total tasks * 100
        const allTasks = await Task.find({ project_id: task.project_id });
        const completedCount = allTasks.filter(t => t.status === 'Completed').length;
        const overallProgress = allTasks.length > 0
            ? Math.round((completedCount / allTasks.length) * 100)
            : 0;

        let projectStatus = 'Pending';
        if (overallProgress >= 100)  projectStatus = 'Completed';
        else if (overallProgress > 0) projectStatus = 'In Progress';

        await Project.findByIdAndUpdate(task.project_id, {
            overall_progress: overallProgress,
            status: projectStatus
        });

        // Log the update
        await ProgressLog.create({
            project_id: task.project_id,
            task_id: task._id,
            student_id: req.user.id,
            progress_percentage: newPct,
            previous_percentage: previousPct,
            note: `Task "${task.title}" marked as ${newStatus}`
        });

        res.json({ task, overall_progress: overallProgress });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
