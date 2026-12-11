const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const TeacherSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Please add a name'],
        },
        email: {
            type: String,
            required: [true, 'Please add an email'],
            unique: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                'Please add a valid email',
            ],
        },
        phoneNumber: {
            type: String,
            default: '',
        },
        password: {
            type: String,
            required: [true, 'Please add a password'],
            minlength: 8,
            select: false, // Don't return password by default
        },
        passwordChangedAt: {
            type: Date,
        },
        profilePhoto: {
            type: String,
            default: 'default.jpg',
        },
    },
    {
        timestamps: true,
    }
);

// Encrypt password using bcrypt
TeacherSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    this.passwordChangedAt = new Date(Date.now() - 1000);
});

// Match user entered password to hashed password in database
TeacherSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Teacher', TeacherSchema);
