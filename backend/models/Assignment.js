const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    project_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        default: null
    },
    assigned_students: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    due_date: {
        type: Date,
        required: true
    },
    max_marks: {
        type: Number,
        default: 100
    }
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);
