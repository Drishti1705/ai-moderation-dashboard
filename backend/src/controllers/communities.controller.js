const db = require('../config/database');

class CommunitiesController {
  
  /**
   * Create a new community
   */
  async createCommunity(req, res) {
    try {
      const { name, description, rules } = req.body;
      const created_by = req.user.id;

      // Validation
      if (!name) {
        return res.status(400).json({ error: 'Community name is required' });
      }

      // Check if community name already exists
      const existingCommunity = await db.query(
        'SELECT id FROM communities WHERE name = $1',
        [name]
      );

      if (existingCommunity.rows.length > 0) {
        return res.status(400).json({ error: 'Community name already exists' });
      }

      // Create community
      const result = await db.query(
        `INSERT INTO communities (name, description, rules, created_by)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, description, rules, created_at`,
        [name, description, JSON.stringify(rules || []), created_by]
      );

      const community = result.rows[0];

      res.status(201).json({
        message: 'Community created successfully',
        community: {
          id: community.id,
          name: community.name,
          description: community.description,
          rules: community.rules,
          created_at: community.created_at
        }
      });

    } catch (error) {
      console.error('Create community error:', error);
      res.status(500).json({ error: 'Failed to create community' });
    }
  }

  /**
   * Get all communities
   */
  async getCommunities(req, res) {
    try {
      const { limit = 20, offset = 0 } = req.query;

      const result = await db.query(
        `SELECT 
          c.id,
          c.name,
          c.description,
          c.created_at,
          u.username as creator,
          (SELECT COUNT(*) FROM posts WHERE community_id = c.id) as post_count,
          (SELECT COUNT(*) FROM posts WHERE community_id = c.id AND status = 'approved') as approved_posts
        FROM communities c
        JOIN users u ON c.created_by = u.id
        WHERE c.is_active = true
        ORDER BY c.created_at DESC
        LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      res.json({
        communities: result.rows,
        count: result.rows.length,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

    } catch (error) {
      console.error('Get communities error:', error);
      res.status(500).json({ error: 'Failed to fetch communities' });
    }
  }

  /**
   * Get a single community by ID
   */
  async getCommunityById(req, res) {
    try {
      const { id } = req.params;

      const result = await db.query(
        `SELECT 
          c.*,
          u.username as creator,
          (SELECT COUNT(*) FROM posts WHERE community_id = c.id) as post_count,
          (SELECT COUNT(*) FROM posts WHERE community_id = c.id AND status = 'approved') as approved_posts,
          (SELECT COUNT(*) FROM posts WHERE community_id = c.id AND status = 'flagged') as flagged_posts
        FROM communities c
        JOIN users u ON c.created_by = u.id
        WHERE c.id = $1 AND c.is_active = true`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Community not found' });
      }

      res.json({ community: result.rows[0] });

    } catch (error) {
      console.error('Get community error:', error);
      res.status(500).json({ error: 'Failed to fetch community' });
    }
  }

  /**
   * Update community settings
   */
  async updateCommunity(req, res) {
    try {
      const { id } = req.params;
      const { name, description, rules, moderation_settings } = req.body;

      // Check if user is admin or community creator
      const communityResult = await db.query(
        'SELECT created_by FROM communities WHERE id = $1',
        [id]
      );

      if (communityResult.rows.length === 0) {
        return res.status(404).json({ error: 'Community not found' });
      }

      if (communityResult.rows[0].created_by !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to update this community' });
      }

      // Update community
      const result = await db.query(
        `UPDATE communities 
         SET name = COALESCE($1, name),
             description = COALESCE($2, description),
             rules = COALESCE($3, rules),
             moderation_settings = COALESCE($4, moderation_settings)
         WHERE id = $5
         RETURNING *`,
        [
          name,
          description,
          rules ? JSON.stringify(rules) : null,
          moderation_settings ? JSON.stringify(moderation_settings) : null,
          id
        ]
      );

      res.json({
        message: 'Community updated successfully',
        community: result.rows[0]
      });

    } catch (error) {
      console.error('Update community error:', error);
      res.status(500).json({ error: 'Failed to update community' });
    }
  }

  /**
   * Delete a community
   */
  async deleteCommunity(req, res) {
    try {
      const { id } = req.params;

      // Check if user is admin or community creator
      const communityResult = await db.query(
        'SELECT created_by FROM communities WHERE id = $1',
        [id]
      );

      if (communityResult.rows.length === 0) {
        return res.status(404).json({ error: 'Community not found' });
      }

      if (communityResult.rows[0].created_by !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to delete this community' });
      }

      // Soft delete (set is_active to false)
      await db.query(
        'UPDATE communities SET is_active = false WHERE id = $1',
        [id]
      );

      res.json({ message: 'Community deleted successfully' });

    } catch (error) {
      console.error('Delete community error:', error);
      res.status(500).json({ error: 'Failed to delete community' });
    }
  }
}

module.exports = new CommunitiesController();