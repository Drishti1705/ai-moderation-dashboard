const moderationService = require('../services/moderation.service');
const db = require('../config/database');

class ModerationController {
  
  /**
   * Get moderation queue
   */
  async getQueue(req, res) {
    try {
      const filters = {
        status: req.query.status || 'flagged',
        severity: req.query.severity,
        limit: parseInt(req.query.limit) || 20,
        offset: parseInt(req.query.offset) || 0
      };

      const queue = await moderationService.getModerationQueue(filters);

      res.json({
        queue,
        count: queue.length,
        filters
      });

    } catch (error) {
      console.error('Get queue error:', error);
      res.status(500).json({ error: 'Failed to fetch moderation queue' });
    }
  }

  /**
   * Take moderation action
   */
  async takeAction(req, res) {
    try {
      const { postId } = req.params;
      const { action, reason } = req.body;
      const moderatorId = req.user.id;

      if (!action) {
        return res.status(400).json({ error: 'Action is required' });
      }

      const result = await moderationService.takeAction(
        postId,
        moderatorId,
        action,
        reason || ''
      );

      res.json({
        message: 'Moderation action completed',
        result
      });

    } catch (error) {
      console.error('Take action error:', error);
      res.status(500).json({ error: 'Failed to complete moderation action' });
    }
  }

  /**
   * Get moderation logs
   */
  async getLogs(req, res) {
    try {
      const { postId, moderatorId, limit = 50, offset = 0 } = req.query;

      let query = `
        SELECT 
          ml.*,
          p.title as post_title,
          u.username as moderator_name
        FROM moderation_logs ml
        LEFT JOIN posts p ON ml.post_id = p.id
        LEFT JOIN users u ON ml.moderator_id = u.id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      if (postId) {
        query += ` AND ml.post_id = $${paramIndex}`;
        params.push(postId);
        paramIndex++;
      }

      if (moderatorId) {
        query += ` AND ml.moderator_id = $${paramIndex}`;
        params.push(moderatorId);
        paramIndex++;
      }

      query += ` ORDER BY ml.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      res.json({
        logs: result.rows,
        count: result.rows.length,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

    } catch (error) {
      console.error('Get logs error:', error);
      res.status(500).json({ error: 'Failed to fetch moderation logs' });
    }
  }
}

module.exports = new ModerationController();