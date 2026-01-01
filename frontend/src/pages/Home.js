import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { postsAPI, communitiesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Home() {
  const [posts, setPosts] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('approved');
  const [selectedCommunity, setSelectedCommunity] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchCommunities();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [filter, selectedCommunity]);

  const fetchCommunities = async () => {
    try {
      const response = await communitiesAPI.getCommunities();
      setCommunities(response.data.communities);
    } catch (error) {
      console.error('Failed to fetch communities:', error);
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = { status: filter };
      if (selectedCommunity) {
        params.community_id = selectedCommunity;
      }
      const response = await postsAPI.getPosts(params);
      setPosts(response.data.posts);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    }
    setLoading(false);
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

  return (
    <div className="container">
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px',
        marginTop: '30px'
      }}>
        <h1>Community Posts</h1>
        {user && (
          <Link to="/create-post" className="btn btn-primary">
            Create Post
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          <div>
            <label style={{ marginRight: '10px', fontWeight: '600' }}>Status:</label>
            <select 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              style={{ 
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db'
              }}
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="flagged">Flagged</option>
              <option value="removed">Removed</option>
              <option value="all">All</option>
            </select>
          </div>

          <div>
            <label style={{ marginRight: '10px', fontWeight: '600' }}>Community:</label>
            <select 
              value={selectedCommunity} 
              onChange={(e) => setSelectedCommunity(e.target.value)}
              style={{ 
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db'
              }}
            >
              <option value="">All Communities</option>
              {communities.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : posts.length === 0 ? (
        <div className="card text-center">
          <p style={{ color: '#6b7280', fontSize: '16px' }}>No posts found</p>
        </div>
      ) : (
        <div>
          {posts.map(post => (
            <div key={post.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <span className={`badge ${getStatusBadge(post.status)}`}>
                      {post.status}
                    </span>
                    <span style={{ color: '#6b7280', fontSize: '14px' }}>
                      in {post.community_name}
                    </span>
                    {post.moderation_score !== null && (
                      <span style={{ 
                        color: post.moderation_score > 0.5 ? '#dc2626' : '#16a34a',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        Score: {(post.moderation_score * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  <Link 
                    to={`/posts/${post.id}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <h3 style={{ marginBottom: '10px', color: '#111827' }}>
                      {post.title || 'Untitled Post'}
                    </h3>
                  </Link>

                  <p style={{ color: '#4b5563', marginBottom: '10px' }}>
                    {post.content.substring(0, 200)}
                    {post.content.length > 200 && '...'}
                  </p>

                  <div style={{ 
                    display: 'flex', 
                    gap: '20px', 
                    fontSize: '14px', 
                    color: '#6b7280' 
                  }}>
                    <span>👤 {post.username}</span>
                    <span>🕐 {formatDate(post.created_at)}</span>
                    {post.flag_count > 0 && (
                      <span style={{ color: '#dc2626', fontWeight: '600' }}>
                        🚩 {post.flag_count} flags
                      </span>
                    )}
                  </div>
                </div>

                <Link to={`/posts/${post.id}`} className="btn btn-secondary">
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;