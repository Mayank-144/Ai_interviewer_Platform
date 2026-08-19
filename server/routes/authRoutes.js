const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Initialize global in-memory users if not exists
global.memoryUsers = global.memoryUsers || [];

// Middleware to check if DB is connected (No longer used to block, just for info)
const checkDbConnection = (req, res, next) => {
    next();
};

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret123', {
        expiresIn: '30d',
    });
};

// @route   POST /api/auth/register
// @access  Public
router.post('/register', checkDbConnection, async (req, res) => {    try {
        const { name, email, password, role } = req.body;

        if (mongoose.connection.readyState !== 1) {
            const userExists = global.memoryUsers.find(u => u.email === email);
            if (userExists) {
                return res.status(400).json({ error: 'User already exists' });
            }

            const user = {
                _id: Date.now().toString(),
                name,
                email,
                password,
                role: role || 'candidate'
            };
            global.memoryUsers.push(user);
            
            return res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: role || 'candidate'
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ error: 'Invalid user data' });
        }
    } catch (error) {
        console.error('❌ [Register Error]:', error.message);
        
        if (error.code === 11000) {
            return res.status(400).json({ error: 'Email already exists' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ error: Object.values(error.errors).map(e => e.message).join(', ') });
        }
        if (error.name === 'MongoTimeoutError' || error.name === 'MongoServerSelectionError') {
            return res.status(503).json({ error: 'Database connection failed. Check backend terminal for details.' });
        }
        
        res.status(500).json({ error: 'Server error during registration. Check backend terminal for details.' });
    }
});

// @route   POST /api/auth/login
// @access  Public
router.post('/login', checkDbConnection, async (req, res) => {
    try {
        const { email, password } = req.body;

        if (mongoose.connection.readyState !== 1) {
            const user = global.memoryUsers.find(u => u.email === email && u.password === password);
            if (user) {
                return res.json({
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    token: generateToken(user._id),
                });
            } else {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
        }

        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ error: 'Invalid email or password' });
        }
    } catch (error) {
        console.error('❌ [Login Error]:', error.message);
        if (error.name === 'MongoTimeoutError' || error.name === 'MongoServerSelectionError') {
            return res.status(503).json({ error: 'Database connection failed. Check backend terminal for details.' });
        }
        res.status(500).json({ error: 'Server error during login. Check backend terminal for details.' });
    }
});

// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, checkDbConnection, async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            const user = global.memoryUsers.find(u => u._id === req.user._id);
            return res.json(user);
        }
        
        const user = await User.findById(req.user._id).select('-password');
        res.json(user);
    } catch (error) {
        console.error('❌ [/me Error]:', error.message);
        res.status(500).json({ error: 'Server error retrieving profile. Check backend terminal for details.' });
    }
});

module.exports = router;
