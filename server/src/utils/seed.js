require('dotenv').config({ path: '../../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');

const seedUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/realtime-chat');

        // Clear existing users
        await User.deleteMany();

        const users = [
            { name: 'Alice Smith', email: 'alice@example.com', password: 'password123' },
            { name: 'Bob Jones', email: 'bob@example.com', password: 'password123' },
            { name: 'Charlie Brown', email: 'charlie@example.com', password: 'password123' },
            { name: 'Diana Prince', email: 'diana@example.com', password: 'password123' }
        ];

        await User.insertMany(users);
        console.log('Successfully seeded users!');
        process.exit();
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedUsers();
