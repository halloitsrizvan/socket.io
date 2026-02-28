const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null, // Null indicates a global/public message
        },
        roomId: {
            type: String,
            required: true,
            default: 'global', // Can be 'global' or customized for private rooms e.g. 'userId1_userId2'
        },
        content: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true, // Automatically manages createdAt and updatedAt
    }
);

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
