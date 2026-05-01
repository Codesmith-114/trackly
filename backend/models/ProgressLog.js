const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
    project_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    task_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        default: null
    },
    student_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    progress_percentage: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    previous_percentage: {
        type: Number,
        default: 0
    },
    note: {
        type: String,
        default: ''
    }
}, { timestamps: true });

// Allow the seed script to override createdAt
progressLogSchema.set('timestamps', { createdAt: 'createdAt', updatedAt: 'updatedAt' });

module.exports = mongoose.model('ProgressLog', progressLogSchema);
