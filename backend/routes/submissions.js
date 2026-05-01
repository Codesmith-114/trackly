const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Submission = require('../models/Submission');
const Task = require('../models/Task');
const { verifyToken, isStudent } = require('../middleware/auth');

// Configure Multer for local storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage });

// Create submission (Student only)
router.post('/', verifyToken, isStudent, upload.single('file'), async (req, res) => {
    try {
        const { task_id, remarks } = req.body;
        
        if (!req.file) {
            return res.status(400).json({ message: 'File is required' });
        }

        const submission = new Submission({
            task_id,
            student_id: req.user.id,
            file_path: req.file.path,
            original_file_name: req.file.originalname,
            remarks
        });

        await submission.save();

        // Optionally update task status to 'Completed'
        await Task.findByIdAndUpdate(task_id, { status: 'Completed', progress_percentage: 100 });

        res.status(201).json(submission);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get submissions for a task
router.get('/task/:taskId', verifyToken, async (req, res) => {
    try {
        const submissions = await Submission.find({ task_id: req.params.taskId }).populate('student_id', 'name email');
        res.json(submissions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
