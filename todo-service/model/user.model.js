const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    login: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true
    },
    token: {
        type: String,
        required: true
    },
    fullName: {
        type: String,
        default: "TP4 Member"
    }
});

const User = mongoose.model("User", userSchema);
module.exports = User;
