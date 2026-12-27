const mongoose = require('mongoose');

const DalisaSettingSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: 'global',
            unique: true,
        },
        weeklyTarget: {
            type: Number,
            default: 3,
            min: 1,
            max: 20,
        },
        updatedBy: {
            type: mongoose.Schema.ObjectId,
            ref: 'Teacher',
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('DalisaSetting', DalisaSettingSchema);
