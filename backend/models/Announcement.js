const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
    teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ['General', 'Exam', 'Assignment', 'Holiday', 'Event', 'Urgent'],
        default: 'General'
    }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
