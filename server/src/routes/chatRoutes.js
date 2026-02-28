const express = require('express');
const { getMessages, getUsers } = require('../controllers/chatController');
const { protectRoute } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/users', protectRoute, getUsers);
router.get('/:roomId', protectRoute, getMessages);

module.exports = router;
