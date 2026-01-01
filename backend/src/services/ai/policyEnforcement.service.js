const textAnalysisService = require('./textAnalysis.service');

class PolicyEnforcementService {
  
  /**
   * Evaluate a complete post (text only)
   */
  async evaluatePost(post, community) {
    try {
      const analyses = [];
      const communityRules = community.rules || [];

      // Analyze text content only
      if (post.content && post.content.trim().length > 0) {
        console.log('Analyzing text content...');
        const textAnalysis = await textAnalysisService.analyzeContent(
          post.content,
          communityRules
        );
        analyses.push({ 
          type: 'text', 
          data: textAnalysis 
        });
      }

      // Note: Images are not analyzed by AI
      // All images are flagged for manual moderator review
      if (post.media_urls && Array.isArray(post.media_urls) && post.media_urls.length > 0) {
        console.log(`⚠️  Post contains ${post.media_urls.length} image(s) - flagged for manual review`);
      }

      // Aggregate all analyses
      const aggregated = this.aggregateAnalyses(analyses);
      
      // Calculate overall moderation score
      const moderationScore = this.calculateModerationScore(aggregated);
      
      // Make final decision
      const decision = this.makeDecision(aggregated, moderationScore, community, post);

      return {
        analyses,
        aggregated,
        moderationScore,
        decision,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('Post evaluation error:', error);
      throw error;
    }
  }

  /**
   * Aggregate multiple analyses into one
   */
  aggregateAnalyses(analyses) {
    const violations = [];
    let maxToxicity = 0;
    let requiresReview = false;
    let allRecommendations = [];

    for (const analysis of analyses) {
      const data = analysis.data;
      
      // Collect violations
      if (data.violations && Array.isArray(data.violations)) {
        violations.push(...data.violations);
      }
      
      // Track maximum scores
      if (data.toxicity_score > maxToxicity) {
        maxToxicity = data.toxicity_score;
      }
      
      // Check if any analysis requires review
      if (data.requires_review) {
        requiresReview = true;
      }
      
      // Collect recommendations
      if (data.recommended_action) {
        allRecommendations.push(data.recommended_action);
      }
    }

    return {
      violations,
      maxToxicity,
      requiresReview,
      allRecommendations,
      analysisCount: analyses.length
    };
  }

  /**
   * Calculate overall moderation score (0 = safe, 1 = definitely violates)
   */
  calculateModerationScore(aggregated) {
    let score = 0;

    // Toxicity contributes 50%
    score += aggregated.maxToxicity * 0.5;
    
    // Violations contribute based on severity
    const severityWeights = { 
      low: 0.1, 
      medium: 0.2, 
      high: 0.3 
    };
    
    for (const violation of aggregated.violations) {
      score += severityWeights[violation.severity] || 0.15;
    }

    // Cap at 1.0
    return Math.min(score, 1.0);
  }

  /**
   * Make moderation decision
   */
  makeDecision(aggregated, moderationScore, community, post) {
    const settings = community.moderation_settings || {};
    const autoRemoveThreshold = settings.auto_remove_threshold || 0.8;
    const autoFlagThreshold = settings.auto_flag_threshold || 0.5;

    // Check for "remove" recommendations
    const hasRemoveRecommendation = aggregated.allRecommendations.includes('remove');
    
    // Check for high severity violations
    const hasHighSeverityViolation = aggregated.violations.some(
      v => v.severity === 'high'
    );

    // Check if post has images (always flag for manual review)
    const hasImages = post.media_urls && post.media_urls.length > 0;

    if (moderationScore >= autoRemoveThreshold || hasRemoveRecommendation || hasHighSeverityViolation) {
      return {
        action: 'remove',
        reason: 'Automatic removal - high violation score or severe content detected',
        requiresReview: moderationScore < 0.95, // Very high confidence = no review needed
        autoModerated: true
      };
    }
    
    if (moderationScore >= autoFlagThreshold || aggregated.requiresReview || hasImages) {
      const reasons = [];
      if (moderationScore >= autoFlagThreshold) {
        reasons.push('potential policy violation');
      }
      if (hasImages) {
        reasons.push('contains images requiring manual review');
      }
      
      return {
        action: 'flag',
        reason: `Flagged for moderator review - ${reasons.join(', ')}`,
        requiresReview: true,
        autoModerated: false
      };
    }
    
    return {
      action: 'approve',
      reason: 'Content approved - no violations detected',
      requiresReview: false,
      autoModerated: true
    };
  }

  /**
   * Quick toxicity check (for real-time filtering)
   */
  async quickCheck(text) {
    try {
      const result = await textAnalysisService.detectToxicity(text);
      return {
        isToxic: result.toxicity_score > 0.6,
        score: result.toxicity_score,
        categories: result.categories
      };
    } catch (error) {
      console.error('Quick check error:', error);
      return { isToxic: false, score: 0, error: true };
    }
  }
}

module.exports = new PolicyEnforcementService();