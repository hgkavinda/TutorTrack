const mongoose = require('mongoose');

const DalisaAttemptSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.ObjectId,
            ref: 'Student',
            required: true,
            index: true,
        },
        grade: {
            type: String,
            enum: ['6', '7', '8', '9', '10', '11'],
            required: true,
            index: true,
        },
        level: {
            type: Number,
            required: true,
            min: 1,
            max: 12,
        },
        modeId: {
            type: String,
            required: true,
            trim: true,
        },
        modeLabel: {
            type: String,
            required: true,
            trim: true,
        },
        size: {
            type: Number,
            required: true,
            min: 3,
            max: 8,
        },
        correct: {
            type: Number,
            required: true,
            min: 0,
        },
        total: {
            type: Number,
            required: true,
            min: 1,
        },
        percentage: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
        timeSeconds: {
            type: Number,
            required: true,
            min: 1,
        },
        stars: {
            type: Number,
            default: 0,
            min: 0,
            max: 3,
        },
        xpEarned: {
            type: Number,
            default: 0,
            min: 0,
        },
        passed: {
            type: Boolean,
            default: false,
        },
        qualified: {
            type: Boolean,
            default: false,
        },
        weekKey: {
            type: String,
            required: true,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

DalisaAttemptSchema.index({ grade: 1, weekKey: 1 });
DalisaAttemptSchema.index({ student: 1, weekKey: 1 });

module.exports = mongoose.model('DalisaAttempt', DalisaAttemptSchema);
