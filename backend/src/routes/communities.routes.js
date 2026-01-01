const express = require('express');
const router = express.Router();
const communitiesController = require('../controllers/communities.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

// Public routes
router.get('/', communitiesController.getCommunities);
router.get('/:id', communitiesController.getCommunityById);

// Protected routes (moderators and admins can create communities)
router.post('/', authenticateToken, requireRole('moderator'), communitiesController.createCommunity);
router.put('/:id', authenticateToken, communitiesController.updateCommunity);
router.delete('/:id', authenticateToken, communitiesController.deleteCommunity);

module.exports = router;