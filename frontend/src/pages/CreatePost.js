import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { postsAPI, communitiesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

function CreatePost() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
    fetchCommunities();
  }, [user, navigate]);

  const fetchCommunities = async () => {
    try {
      const response = await communitiesAPI.getCommunities();
      setCommunities(response.data.communities);
      if (response.data.communities.length > 0) {
        setCommunityId(response.data.communities[0].id);
      }
    } catch (error) {
      setError('Failed to load communities');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!communityId) {
      setError('Please select a community');
      setLoading(false);
      return;
    }

    try {
      const response = await postsAPI.createPost({
        community_id: communityId,
        title,
        content
      });

      setSuccess('Post created successfully! AI moderation is running...');
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate(`/posts/${response.data.post.id}`);
      }, 2000);

    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create post');
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '800px', marginTop: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>Create New Post</h1>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Community *</label>
            <select
              className="form-control"
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              required
            >
              <option value="">Select a community</option>
              {communities.map(community => (
                <option key={community.id} value={community.id}>
                  {community.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Title (optional)</label>
            <input
              type="text"
              className="form-control"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title"
              maxLength={500}
            />
          </div>

          <div className="form-group">
            <label>Content *</label>
            <textarea
              className="form-control"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your post content here..."
              required
              rows={8}
            />
            <small style={{ color: '#6b7280' }}>
              Your post will be automatically moderated by AI
            </small>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Post'}
            </button>
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={() => navigate('/')}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ marginTop: '20px', backgroundColor: '#f9fafb' }}>
        <h3 style={{ fontSize: '16px', marginBottom: '10px' }}>ℹ️ AI Moderation</h3>
        <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '10px' }}>
          Your post will be automatically analyzed for:
        </p>
        <ul style={{ fontSize: '14px', color: '#6b7280', paddingLeft: '20px' }}>
          <li>Toxicity and hate speech</li>
          <li>Spam and promotional content</li>
          <li>Policy violations</li>
          <li>Sentiment analysis</li>
        </ul>
        <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '10px' }}>
          Posts are typically reviewed within seconds!
        </p>
      </div>
    </div>
  );
}

export default CreatePost;