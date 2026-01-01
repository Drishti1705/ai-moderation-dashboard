const express = require('express');
const router = express.Router();
const moderationController = require('../controllers/moderation.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

// All moderation routes require moderator role
router.use(authenticateToken);
router.use(requireRole('moderator'));

router.get('/queue', moderationController.getQueue);
router.post('/posts/:postId/action', moderationController.takeAction);
router.get('/logs', moderationController.getLogs);

module.exports = router;