const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assigned_students: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    deadline: {
        type: Date,
        required: true
    },
    overall_progress: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Completed', 'Overdue'],
        default: 'Pending'
    }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
