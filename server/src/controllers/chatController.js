const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Get messages for a specific room (or global)
// @route   GET /api/chat/:roomId
// @access  Private
const getMessages = async (req, res) => {
    try {
        const { roomId } = req.params;

        // Validate that roomId is either 'global' or a private room ID format e.g., 'id1_id2'
        if (!roomId) {
            return res.status(400).json({ message: 'Room ID is required' });
        }

        // Fetch messages, populate sender name
        const messages = await Message.find({ roomId })
            .populate('sender', 'name email _id')
            .sort({ createdAt: 1 }); // Oldest first, ascending

        res.json(messages);
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ message: 'Server error while fetching messages' });
    }
};

// @desc    Get list of all users
// @route   GET /api/chat/users
// @access  Private
const getUsers = async (req, res) => {
    try {
        // Return all users except the currently logged in user
        const users = await User.find({ _id: { $ne: req.user._id } })
            .select('-password -__v')
            .sort({ name: 1 });

        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Server error while fetching users' });
    }
};

module.exports = {
    getMessages,
    getUsers,
};
