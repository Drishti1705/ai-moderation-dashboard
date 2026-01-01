const Groq = require('groq-sdk');
require('dotenv').config();

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// AI Configuration
const aiConfig = {
  models: {
    // Groq available models for text analysis
    llama: 'llama-3.3-70b-versatile',      // Best for detailed analysis
    fast: 'llama-3.1-8b-instant',          // Fast responses
  },
  
  maxTokens: {
    analysis: 2000,
    quick: 1000,
    detailed: 4000
  },
  
  temperature: {
    precise: 0.2,    // For moderation (less creative, more consistent)
    balanced: 0.5,
    creative: 0.8
  }
};

module.exports = { groq, aiConfig };