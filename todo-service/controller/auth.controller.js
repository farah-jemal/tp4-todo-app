const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const User = require('../model/user.model');

// Seed default TP4 user into MongoDB "users" collection if not already present
async function ensureDefaultUser() {
    try {
        const existing = await User.findOne({ login: 'mail@gmail.com' });
        if (!existing) {
            await User.create({
                login: 'mail@gmail.com',
                password: 'bingo',
                token: 'ffo33dde',
                fullName: 'TP4 Workspace User'
            });
            console.log('Seeded default TP4 user (mail@gmail.com)');
        }
    } catch (err) {
        console.error('Error seeding default user:', err.message);
    }
}

ensureDefaultUser();

// Authenticate user against MongoDB users collection
router.post('/login', async (req, res) => {
    try {
        const login = (req.body.login || '').trim().toLowerCase();
        const password = req.body.password || '';

        if (!login || !password) {
            return res.status(400).json({ message: 'Login and password are required' });
        }

        const user = await User.findOne({ login, password });
        if (!user) {
            return res.status(401).json({ message: 'Invalid login or password' });
        }

        res.json({
            _id: user._id,
            login: user.login,
            token: user.token,
            fullName: user.fullName
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Register a new user into MongoDB users collection
router.post('/register', async (req, res) => {
    try {
        const login = (req.body.login || '').trim().toLowerCase();
        const password = req.body.password || '';
        const fullName = (req.body.fullName || '').trim() || login.split('@')[0] || 'TP4 Member';

        if (!login || !password) {
            return res.status(400).json({ message: 'Login and password are required' });
        }

        const existing = await User.findOne({ login });
        if (existing) {
            return res.status(409).json({ message: 'An account with this login already exists' });
        }

        const token = crypto.randomBytes(12).toString('hex');
        const user = await User.create({ login, password, token, fullName });

        res.status(201).json({
            _id: user._id,
            login: user.login,
            token: user.token,
            fullName: user.fullName
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// List users (without passwords)
router.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, { password: 0 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
