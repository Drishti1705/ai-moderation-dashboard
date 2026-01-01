const db = require('../config/database');
const policyEnforcementService = require('./ai/policyEnforcement.service');

class ModerationService {
  
  /**
   * Moderate a new post
   */
  async moderatePost(postId) {
    try {
      // Get post details
      const postResult = await db.query(
        `SELECT p.*, c.rules, c.moderation_settings, u.trust_score
         FROM posts p
         JOIN communities c ON p.community_id = c.id
         JOIN users u ON p.user_id = u.id
         WHERE p.id = $1`,
        [postId]
      );

      if (postResult.rows.length === 0) {
        throw new Error('Post not found');
      }

      const post = postResult.rows[0];
      const community = {
        rules: post.rules,
        moderation_settings: post.moderation_settings
      };

      console.log(`\n🔍 Moderating post ${postId}...`);

      // Run AI analysis
      const evaluation = await policyEnforcementService.evaluatePost(post, community);

      // Update post with AI analysis
      await db.query(
        `UPDATE posts 
         SET ai_analysis = $1, 
             moderation_score = $2,
             status = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [
          JSON.stringify(evaluation),
          evaluation.moderationScore,
          evaluation.decision.action === 'approve' ? 'approved' : 
          evaluation.decision.action === 'remove' ? 'removed' : 'flagged',
          postId
        ]
      );

      // Log moderation action
      await db.query(
        `INSERT INTO moderation_logs 
         (post_id, action, reason, ai_recommendation, manual_override)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          postId,
          evaluation.decision.action,
          evaluation.decision.reason,
          JSON.stringify(evaluation),
          false
        ]
      );

      console.log(`✅ Post moderated: ${evaluation.decision.action}`);
      console.log(`   Score: ${(evaluation.moderationScore * 100).toFixed(1)}%`);
      console.log(`   Violations: ${evaluation.aggregated.violations.length}`);

      return evaluation;
      
    } catch (error) {
      console.error('Moderation service error:', error);
      throw error;
    }
  }

  /**
   * Get moderation queue for review
   */
  async getModerationQueue(filters = {}) {
    try {
      const { status = 'flagged', severity, limit = 20, offset = 0 } = filters;

      let query = `
        SELECT 
          p.*,
          u.username,
          u.trust_score,
          c.name as community_name,
          (SELECT COUNT(*) FROM content_flags WHERE post_id = p.id AND status = 'pending') as flag_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        JOIN communities c ON p.community_id = c.id
        WHERE p.status = $1
      `;

      const params = [status];
      let paramIndex = 2;

      // Add severity filter
      if (severity && severity !== 'all') {
        query += ` AND p.ai_analysis->>'aggregated'->>'violations' @> '[{"severity":"${severity}"}]'`;
      }

      query += ` ORDER BY p.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);
      return result.rows;
      
    } catch (error) {
      console.error('Get queue error:', error);
      throw error;
    }
  }

  /**
   * Manual moderation action
   */
  async takeAction(postId, moderatorId, action, reason) {
    try {
      // Valid actions: approve, flag, remove, ban_user
      const validActions = ['approve', 'flag', 'remove', 'ban_user'];
      
      if (!validActions.includes(action)) {
        throw new Error('Invalid moderation action');
      }

      // Update post status
      const newStatus = action === 'approve' ? 'approved' : 
                       action === 'remove' ? 'removed' : 'flagged';

      await db.query(
        `UPDATE posts 
         SET status = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newStatus, postId]
      );

      // Log action
      await db.query(
        `INSERT INTO moderation_logs 
         (post_id, moderator_id, action, reason, manual_override)
         VALUES ($1, $2, $3, $4, $5)`,
        [postId, moderatorId, action, reason, true]
      );

      // If banning user, handle that
      if (action === 'ban_user') {
        const postResult = await db.query('SELECT user_id FROM posts WHERE id = $1', [postId]);
        if (postResult.rows.length > 0) {
          await db.query(
            'UPDATE users SET is_active = false WHERE id = $1',
            [postResult.rows[0].user_id]
          );
        }
      }

      console.log(`✅ Manual action taken: ${action} by moderator ${moderatorId}`);

      return { success: true, action, postId };
      
    } catch (error) {
      console.error('Take action error:', error);
      throw error;
    }
  }
}

module.exports = new ModerationService();