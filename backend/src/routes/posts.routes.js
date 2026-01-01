const express = require('express');
const router = express.Router();
const postsController = require('../controllers/posts.controller');
const { authenticateToken } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

// Public routes
router.get('/', postsController.getPosts);
router.get('/:id', postsController.getPostById);

// Protected routes
router.post('/', authenticateToken, checkPermission('create_post'), postsController.createPost);
router.put('/:id', authenticateToken, checkPermission('edit_own_post'), postsController.updatePost);
router.delete('/:id', authenticateToken, checkPermission('delete_own_post'), postsController.deletePost);
router.post('/:id/flag', authenticateToken, checkPermission('flag_content'), postsController.flagPost);

module.exports = router;