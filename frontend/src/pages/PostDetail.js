import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { postsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

function PostDetail() {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flagType, setFlagType] = useState('spam');
  const [flagDescription, setFlagDescription] = useState('');
  const [message, setMessage] = useState('');
  
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    setLoading(true);
    try {
      const response = await postsAPI.getPostById(id);
      setPost(response.data.post);
    } catch (error) {
      console.error('Failed to fetch post:', error);
      setMessage('Post not found');
    }
    setLoading(false);
  };

  const handleFlag = async (e) => {
    e.preventDefault();
    try {
      await postsAPI.flagPost(id, {
        flag_type: flagType,
        description: flagDescription
      });
      setMessage('Post flagged successfully');
      setFlagModalOpen(false);
      setFlagDescription('');
      fetchPost();
    } catch (error) {
      setMessage('Failed to flag post');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await postsAPI.deletePost(id);
        navigate('/');
      } catch (error) {
        setMessage('Failed to delete post');
      }
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-pending',
      approved: 'badge-approved',
      flagged: 'badge-flagged',
      removed: 'badge-removed'
    };
    return badges[status] || 'badge-pending';
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="container">
        <div className="card text-center">
          <p>{message || 'Post not found'}</p>
        </div>
      </div>
    );
  }

  const aiAnalysis = post.ai_analysis ? 
    (typeof post.ai_analysis === 'string' ? JSON.parse(post.ai_analysis) : post.ai_analysis) 
    : null;

  return (
    <div className="container" style={{ maxWidth: '900px', marginTop: '30px' }}>
      {message && (
        <div className="alert alert-success">
          {message}
        </div>
      )}

      {/* Post Content */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
          <div>
            <span className={`badge ${getStatusBadge(post.status)}`}>
              {post.status}
            </span>
            <span style={{ marginLeft: '10px', color: '#6b7280' }}>
              in {post.community_name}
            </span>
          </div>

          {user && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                className="btn btn-secondary"
                onClick={() => setFlagModalOpen(true)}
              >
                🚩 Flag
              </button>
              {(user.id === post.user_id || user.role === 'admin') && (
                <button 
                  className="btn btn-danger"
                  onClick={handleDelete}
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>

        <h1 style={{ marginBottom: '20px' }}>
          {post.title || 'Untitled Post'}
        </h1>

        <div style={{ 
          display: 'flex', 
          gap: '20px', 
          marginBottom: '30px',
          fontSize: '14px',
          color: '#6b7280'
        }}>
          <span>👤 {post.username}</span>
          <span>🕐 {formatDate(post.created_at)}</span>
          <span>⭐ Trust Score: {(post.trust_score * 100).toFixed(0)}%</span>
        </div>

        <div style={{ 
          whiteSpace: 'pre-wrap',
          lineHeight: '1.6',
          fontSize: '16px',
          marginBottom: '30px'
        }}>
          {post.content}
        </div>

        {post.moderation_score !== null && (
          <div style={{ 
            padding: '15px',
            backgroundColor: post.moderation_score > 0.5 ? '#fee2e2' : '#d1fae5',
            borderRadius: '6px',
            marginTop: '20px'
          }}>
            <strong>Moderation Score: </strong>
            <span style={{ 
              color: post.moderation_score > 0.5 ? '#dc2626' : '#16a34a',
              fontWeight: '600'
            }}>
              {(post.moderation_score * 100).toFixed(1)}%
            </span>
          </div>
        )}
      </div>

      {/* AI Analysis */}
      {aiAnalysis && (
        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '20px' }}>
            🤖 AI Moderation Analysis
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <strong>Decision:</strong>
              <span style={{ marginLeft: '10px' }}>
                {aiAnalysis.decision?.action || 'N/A'}
              </span>
            </div>

            <div>
              <strong>Toxicity:</strong>
              <span style={{ marginLeft: '10px', color: aiAnalysis.aggregated?.maxToxicity > 0.5 ? '#dc2626' : '#16a34a' }}>
                {((aiAnalysis.aggregated?.maxToxicity || 0) * 100).toFixed(1)}%
              </span>
            </div>

            <div>
              <strong>Violations:</strong>
              <span style={{ marginLeft: '10px' }}>
                {aiAnalysis.aggregated?.violations?.length || 0}
              </span>
            </div>

            <div>
              <strong>Confidence:</strong>
              <span style={{ marginLeft: '10px' }}>
                {(aiAnalysis.moderationScore * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {aiAnalysis.aggregated?.violations?.length > 0 && (
            <div style={{ marginTop: '20px' }}>
              <strong>Detected Violations:</strong>
              <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                {aiAnalysis.aggregated.violations.map((v, i) => (
                  <li key={i} style={{ marginBottom: '10px' }}>
                    <strong>{v.rule || v.type}</strong> ({v.severity})
                    {v.explanation && <span> - {v.explanation}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ 
            marginTop: '20px',
            padding: '10px',
            backgroundColor: '#f9fafb',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            <strong>Reason: </strong>
            {aiAnalysis.decision?.reason}
          </div>
        </div>
      )}

      {/* Flag Modal */}
      {flagModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '500px', width: '90%' }}>
            <h2 style={{ marginBottom: '20px' }}>Flag Post</h2>

            <form onSubmit={handleFlag}>
              <div className="form-group">
                <label>Flag Type</label>
                <select
                  className="form-control"
                  value={flagType}
                  onChange={(e) => setFlagType(e.target.value)}
                  required
                >
                  <option value="spam">Spam</option>
                  <option value="harassment">Harassment</option>
                  <option value="hate_speech">Hate Speech</option>
                  <option value="misinformation">Misinformation</option>
                  <option value="inappropriate">Inappropriate Content</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="form-control"
                  value={flagDescription}
                  onChange={(e) => setFlagDescription(e.target.value)}
                  placeholder="Explain why you're flagging this post..."
                  rows={4}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn btn-primary">
                  Submit Flag
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setFlagModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PostDetail;