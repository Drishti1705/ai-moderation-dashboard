import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { moderationAPI, postsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

function ModerationQueue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('flagged');
  const [actionLoading, setActionLoading] = useState({});
  const [message, setMessage] = useState('');
  
  const { user, isModerator } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isModerator()) {
      navigate('/');
      return;
    }
    fetchQueue();
  }, [filter]);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const response = await moderationAPI.getQueue({ status: filter });
      setQueue(response.data.queue);
    } catch (error) {
      console.error('Failed to fetch queue:', error);
    }
    setLoading(false);
  };

  const handleAction = async (postId, action) => {
    const reason = prompt(`Reason for ${action}:`);
    if (!reason && action !== 'approve') return;

    setActionLoading({ ...actionLoading, [postId]: true });
    
    try {
      await moderationAPI.takeAction(postId, {
        action,
        reason: reason || 'Approved by moderator'
      });
      
      setMessage(`Post ${action}d successfully`);
      fetchQueue();
      
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to take action');
    }
    
    setActionLoading({ ...actionLoading, [postId]: false });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const getScoreColor = (score) => {
    if (score > 0.7) return '#dc2626';
    if (score > 0.4) return '#f59e0b';
    return '#16a34a';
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

  return (
    <div className="container" style={{ marginTop: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>Moderation Queue</h1>

      {message && (
        <div className="alert alert-success">
          {message}
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <label style={{ fontWeight: '600' }}>Status:</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className={`btn ${filter === 'flagged' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('flagged')}
            >
              Flagged ({queue.filter(p => p.status === 'flagged').length})
            </button>
            <button
              className={`btn ${filter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('pending')}
            >
              Pending
            </button>
            <button
              className={`btn ${filter === 'removed' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('removed')}
            >
              Removed
            </button>
          </div>
        </div>
      </div>

      {/* Queue Items */}
      {queue.length === 0 ? (
        <div className="card text-center">
          <p style={{ color: '#6b7280', fontSize: '16px' }}>
            🎉 Queue is empty! No posts need moderation.
          </p>
        </div>
      ) : (
        <div>
          {queue.map(post => {
            const aiAnalysis = post.ai_analysis ? 
              (typeof post.ai_analysis === 'string' ? JSON.parse(post.ai_analysis) : post.ai_analysis) 
              : null;

            return (
              <div key={post.id} className="card">
                {/* Header */}
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'start',
                  marginBottom: '15px'
                }}>
                  <div>
                    <span className="badge badge-flagged">{post.status}</span>
                    <span style={{ marginLeft: '10px', color: '#6b7280' }}>
                      in {post.community_name}
                    </span>
                    {post.flag_count > 0 && (
                      <span style={{ 
                        marginLeft: '10px',
                        color: '#dc2626',
                        fontWeight: '600'
                      }}>
                        🚩 {post.flag_count} flags
                      </span>
                    )}
                  </div>

                  {post.moderation_score !== null && (
                    <div style={{ 
                      fontSize: '20px',
                      fontWeight: 'bold',
                      color: getScoreColor(post.moderation_score)
                    }}>
                      {(post.moderation_score * 100).toFixed(0)}%
                    </div>
                  )}
                </div>

                {/* User Info */}
                <div style={{ 
                  display: 'flex', 
                  gap: '20px',
                  fontSize: '14px',
                  color: '#6b7280',
                  marginBottom: '15px'
                }}>
                  <span>👤 {post.username}</span>
                  <span>⭐ Trust: {(post.trust_score * 100).toFixed(0)}%</span>
                  <span>🕐 {formatDate(post.created_at)}</span>
                </div>

                {/* Content */}
                <h3 style={{ marginBottom: '10px' }}>
                  {post.title || 'Untitled Post'}
                </h3>
                <p style={{ 
                  color: '#4b5563',
                  marginBottom: '15px',
                  whiteSpace: 'pre-wrap'
                }}>
                  {post.content.substring(0, 300)}
                  {post.content.length > 300 && '...'}
                </p>

                {/* AI Analysis */}
                {aiAnalysis && (
                  <div style={{ 
                    backgroundColor: '#f9fafb',
                    padding: '15px',
                    borderRadius: '6px',
                    marginBottom: '15px'
                  }}>
                    <strong style={{ display: 'block', marginBottom: '10px' }}>
                      🤖 AI Analysis:
                    </strong>

                    <div style={{ 
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '15px',
                      fontSize: '14px'
                    }}>
                      <div>
                        <strong>Recommendation:</strong><br/>
                        <span style={{ 
                          color: aiAnalysis.decision?.action === 'remove' ? '#dc2626' : 
                                 aiAnalysis.decision?.action === 'flag' ? '#f59e0b' : '#16a34a'
                        }}>
                          {aiAnalysis.decision?.action || 'N/A'}
                        </span>
                      </div>

                      <div>
                        <strong>Toxicity:</strong><br/>
                        <span style={{ 
                          color: getScoreColor(aiAnalysis.aggregated?.maxToxicity || 0)
                        }}>
                          {((aiAnalysis.aggregated?.maxToxicity || 0) * 100).toFixed(1)}%
                        </span>
                      </div>

                      <div>
                        <strong>Violations:</strong><br/>
                        <span style={{ 
                          color: aiAnalysis.aggregated?.violations?.length > 0 ? '#dc2626' : '#16a34a'
                        }}>
                          {aiAnalysis.aggregated?.violations?.length || 0}
                        </span>
                      </div>
                    </div>

                    {aiAnalysis.aggregated?.violations?.length > 0 && (
                      <div style={{ marginTop: '10px' }}>
                        <strong>Violations:</strong>
                        <ul style={{ 
                          marginTop: '5px',
                          paddingLeft: '20px',
                          fontSize: '13px'
                        }}>
                          {aiAnalysis.aggregated.violations.map((v, i) => (
                            <li key={i}>
                              <strong>{v.rule || v.type}</strong> ({v.severity})
                              {v.explanation && ` - ${v.explanation.substring(0, 100)}`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div style={{ 
                      marginTop: '10px',
                      fontSize: '13px',
                      color: '#6b7280'
                    }}>
                      <strong>Reason: </strong>
                      {aiAnalysis.decision?.reason}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div style={{ 
                  display: 'flex', 
                  gap: '10px',
                  paddingTop: '15px',
                  borderTop: '1px solid #e5e7eb'
                }}>
                  <button
                    className="btn btn-success"
                    onClick={() => handleAction(post.id, 'approve')}
                    disabled={actionLoading[post.id]}
                  >
                    ✅ Approve
                  </button>
                  
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleAction(post.id, 'flag')}
                    disabled={actionLoading[post.id]}
                  >
                    🚩 Flag for Review
                  </button>
                  
                  <button
                    className="btn btn-danger"
                    onClick={() => handleAction(post.id, 'remove')}
                    disabled={actionLoading[post.id]}
                  >
                    ❌ Remove
                  </button>

                  <button
                    className="btn btn-secondary"
                    onClick={() => window.open(`/posts/${post.id}`, '_blank')}
                    style={{ marginLeft: 'auto' }}
                  >
                    View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ModerationQueue;