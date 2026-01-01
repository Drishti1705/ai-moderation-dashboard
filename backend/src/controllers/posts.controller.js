const db = require('../config/database');
const moderationService = require('../services/moderation.service');

class PostsController {
  
  /**
   * Create a new post
   */
  async createPost(req, res) {
    try {
      const { community_id, title, content } = req.body;
      const user_id = req.user.id;

      // Validation
      if (!community_id || !content) {
        return res.status(400).json({ error: 'Community ID and content are required' });
      }

      // Check if community exists
      const communityResult = await db.query(
        'SELECT id, moderation_settings FROM communities WHERE id = $1 AND is_active = true',
        [community_id]
      );

      if (communityResult.rows.length === 0) {
        return res.status(404).json({ error: 'Community not found' });
      }

      // Create post
      const postResult = await db.query(
        `INSERT INTO posts (community_id, user_id, title, content, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, community_id, user_id, title, content, status, created_at`,
        [community_id, user_id, title, content, 'pending']
      );

      const post = postResult.rows[0];

      console.log(`\n📝 New post created: ${post.id}`);
      console.log(`   User: ${user_id}`);
      console.log(`   Community: ${community_id}`);

      // Start AI moderation asynchronously
      moderationService.moderatePost(post.id)
        .then(evaluation => {
          console.log(`✅ Post ${post.id} moderated: ${evaluation.decision.action}`);
        })
        .catch(error => {
          console.error(`❌ Moderation failed for post ${post.id}:`, error.message);
        });

      res.status(201).json({
        message: 'Post created successfully',
        post: {
          id: post.id,
          community_id: post.community_id,
          title: post.title,
          content: post.content,
          status: post.status,
          created_at: post.created_at
        }
      });

    } catch (error) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  }

  /**
   * Get all posts (with filters)
   */
  async getPosts(req, res) {
    try {
      const { 
        community_id, 
        status = 'approved', 
        limit = 20, 
        offset = 0 
      } = req.query;

      let query = `
        SELECT 
          p.id,
          p.title,
          p.content,
          p.status,
          p.moderation_score,
          p.created_at,
          p.updated_at,
          u.username,
          u.trust_score,
          c.name as community_name,
          (SELECT COUNT(*) FROM content_flags WHERE post_id = p.id AND status = 'pending') as flag_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        JOIN communities c ON p.community_id = c.id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      // Filter by community
      if (community_id) {
        query += ` AND p.community_id = $${paramIndex}`;
        params.push(community_id);
        paramIndex++;
      }

      // Filter by status
      if (status && status !== 'all') {
        query += ` AND p.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }

      query += ` ORDER BY p.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      res.json({
        posts: result.rows,
        count: result.rows.length,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

    } catch (error) {
      console.error('Get posts error:', error);
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  }

  /**
   * Get a single post by ID
   */
  async getPostById(req, res) {
    try {
      const { id } = req.params;

      const result = await db.query(
        `SELECT 
          p.*,
          u.username,
          u.trust_score,
          c.name as community_name,
          c.rules as community_rules
        FROM posts p
        JOIN users u ON p.user_id = u.id
        JOIN communities c ON p.community_id = c.id
        WHERE p.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      res.json({ post: result.rows[0] });

    } catch (error) {
      console.error('Get post error:', error);
      res.status(500).json({ error: 'Failed to fetch post' });
    }
  }

  /**
   * Update a post (only by owner)
   */
  async updatePost(req, res) {
    try {
      const { id } = req.params;
      const { title, content } = req.body;
      const user_id = req.user.id;

      // Check if post exists and user owns it
      const postResult = await db.query(
        'SELECT user_id FROM posts WHERE id = $1',
        [id]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (postResult.rows[0].user_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to update this post' });
      }

      // Update post and reset moderation
      const result = await db.query(
        `UPDATE posts 
         SET title = COALESCE($1, title),
             content = COALESCE($2, content),
             status = 'pending',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [title, content, id]
      );

      // Re-moderate the updated post
      moderationService.moderatePost(id)
        .catch(error => console.error('Re-moderation failed:', error));

      res.json({
        message: 'Post updated successfully',
        post: result.rows[0]
      });

    } catch (error) {
      console.error('Update post error:', error);
      res.status(500).json({ error: 'Failed to update post' });
    }
  }

  /**
   * Delete a post
   */
  async deletePost(req, res) {
    try {
      const { id } = req.params;
      const user_id = req.user.id;

      // Check if post exists and user owns it
      const postResult = await db.query(
        'SELECT user_id FROM posts WHERE id = $1',
        [id]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (postResult.rows[0].user_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to delete this post' });
      }

      // Delete post (cascades to related records)
      await db.query('DELETE FROM posts WHERE id = $1', [id]);

      res.json({ message: 'Post deleted successfully' });

    } catch (error) {
      console.error('Delete post error:', error);
      res.status(500).json({ error: 'Failed to delete post' });
    }
  }

  /**
   * Flag a post for review
   */
  async flagPost(req, res) {
    try {
      const { id } = req.params;
      const { flag_type, description } = req.body;
      const user_id = req.user.id;

      if (!flag_type) {
        return res.status(400).json({ error: 'Flag type is required' });
      }

      // Check if post exists
      const postResult = await db.query(
        'SELECT id FROM posts WHERE id = $1',
        [id]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Create flag
      const flagResult = await db.query(
        `INSERT INTO content_flags (post_id, flagged_by, flag_type, description, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [id, user_id, flag_type, description, 'pending']
      );

      // Update post status to flagged if not already removed
      await db.query(
        `UPDATE posts 
         SET status = 'flagged' 
         WHERE id = $1 AND status != 'removed'`,
        [id]
      );

      res.status(201).json({
        message: 'Post flagged successfully',
        flag: flagResult.rows[0]
      });

    } catch (error) {
      console.error('Flag post error:', error);
      res.status(500).json({ error: 'Failed to flag post' });
    }
  }
}

module.exports = new PostsController();