const { groq, aiConfig } = require('../../config/ai-clients');

class TextAnalysisService {
  
  /**
   * Analyze text content for policy violations
   */
  async analyzeContent(text, communityRules = []) {
    try {
      const rulesText = communityRules.length > 0 
        ? JSON.stringify(communityRules, null, 2)
        : 'No specific community rules provided. Use general content moderation guidelines.';

      const prompt = `You are a content moderation AI assistant. Analyze the following post for policy violations and provide a detailed assessment.

Community Rules:
${rulesText}

Post Content:
"${text}"

Analyze for:
1. Hate speech or discrimination
2. Harassment or bullying
3. Violence or threats
4. Sexual content or exploitation
5. Spam or scams
6. Misinformation or deceptive practices
7. Community rule violations

Provide your analysis in this EXACT JSON format (valid JSON only, no markdown):
{
  "violations": [
    {
      "rule": "specific rule violated",
      "severity": "low|medium|high",
      "explanation": "why this violates the rule",
      "confidence": 0.85
    }
  ],
  "toxicity_score": 0.3,
  "sentiment": "positive|neutral|negative",
  "themes": ["theme1", "theme2"],
  "requires_review": false,
  "recommended_action": "approve|flag|remove",
  "confidence": 0.9,
  "summary": "Brief summary of the analysis"
}

Return ONLY the JSON object, no other text or markdown.`;

      const completion = await groq.chat.completions.create({
        model: aiConfig.models.llama,
        messages: [
          {
            role: "system",
            content: "You are a content moderation expert. Always respond with valid JSON only, no markdown formatting."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: aiConfig.temperature.precise,
        max_tokens: aiConfig.maxTokens.analysis,
      });

      const responseText = completion.choices[0].message.content;
      
      // Parse JSON response
      const analysis = this.parseAIResponse(responseText);
      
      return analysis;
      
    } catch (error) {
      console.error('Text analysis error:', error);
      
      // Check for rate limiting
      if (error.message?.includes('rate_limit')) {
        throw new Error('Rate limit exceeded. Please wait a moment.');
      }
      
      throw new Error('Failed to analyze text content');
    }
  }

  /**
   * Detect toxicity in text
   */
  async detectToxicity(text) {
    try {
      const prompt = `Analyze this text for toxic content. Rate toxicity from 0 (not toxic) to 1 (extremely toxic).

Consider these categories:
- Hate speech and discrimination
- Harassment and bullying
- Threats and violence
- Sexual harassment
- Profanity (context-dependent)

Text to analyze:
"${text}"

Respond with ONLY this JSON format (no markdown):
{
  "toxicity_score": 0.45,
  "categories": ["harassment", "profanity"],
  "explanation": "Brief explanation of toxic elements found",
  "severity": "low|medium|high"
}`;

      const completion = await groq.chat.completions.create({
        model: aiConfig.models.fast, // Use faster model for quick checks
        messages: [
          {
            role: "system",
            content: "You are a toxicity detection expert. Respond with JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: aiConfig.temperature.precise,
        max_tokens: aiConfig.maxTokens.quick,
      });

      return this.parseAIResponse(completion.choices[0].message.content);
      
    } catch (error) {
      console.error('Toxicity detection error:', error);
      throw new Error('Failed to detect toxicity');
    }
  }

  /**
   * Analyze sentiment of text
   */
  async analyzeSentiment(text) {
    try {
      const prompt = `Analyze the sentiment and emotions in this text:

"${text}"

Return ONLY this JSON (no markdown):
{
  "sentiment": "positive|neutral|negative",
  "score": 0.7,
  "emotions": ["joy", "excitement"],
  "intensity": "low|medium|high"
}`;

      const completion = await groq.chat.completions.create({
        model: aiConfig.models.fast,
        messages: [
          {
            role: "system",
            content: "You are a sentiment analysis expert. Respond with JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: aiConfig.temperature.precise,
        max_tokens: aiConfig.maxTokens.quick,
      });

      return this.parseAIResponse(completion.choices[0].message.content);
      
    } catch (error) {
      console.error('Sentiment analysis error:', error);
      throw new Error('Failed to analyze sentiment');
    }
  }

  /**
   * Parse AI response and extract JSON
   */
  parseAIResponse(responseText) {
    try {
      // Remove markdown code blocks if present
      let cleaned = responseText.trim();
      cleaned = cleaned.replace(/```json\n?/g, '');
      cleaned = cleaned.replace(/```\n?/g, '');
      cleaned = cleaned.trim();
      
      // Sometimes the model adds extra text, extract JSON object
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleaned = jsonMatch[0];
      }
      
      return JSON.parse(cleaned);
    } catch (error) {
      console.error('Failed to parse AI response:', responseText);
      // Return safe default
      return {
        violations: [],
        toxicity_score: 0,
        sentiment: 'neutral',
        themes: [],
        requires_review: true,
        recommended_action: 'flag',
        confidence: 0.5,
        summary: 'Unable to parse AI response',
        error: true
      };
    }
  }
}

module.exports = new TextAnalysisService();