const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = 'mongodb://127.0.0.1:27017/ai_interview';

mongoose.connect(MONGO_URI, { family: 4 })
    .then(async () => {
        try {
            const user = await User.create({
                name: 'Test',
                email: 'test' + Math.random() + '@example.com',
                password: 'password123',
                role: 'candidate'
            });
            console.log('User created:', user);
        } catch (error) {
            console.error('CREATE ERROR:', error);
        }
        process.exit();
    });
