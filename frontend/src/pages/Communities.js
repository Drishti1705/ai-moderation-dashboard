import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { communitiesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Communities() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isModerator } = useAuth();

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const response = await communitiesAPI.getCommunities();
      setCommunities(response.data.communities);
    } catch (error) {
      console.error('Failed to fetch communities:', error);
    }
    setLoading(false);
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
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px'
      }}>
        <h1>Communities</h1>
        {isModerator() && (
          <Link to="/create-community" className="btn btn-primary">
            Create Community
          </Link>
        )}
      </div>

      {communities.length === 0 ? (
        <div className="card text-center">
          <p style={{ color: '#6b7280' }}>No communities found</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {communities.map(community => (
            <div key={community.id} className="card">
              <h3 style={{ marginBottom: '10px' }}>{community.name}</h3>
              <p style={{ color: '#6b7280', marginBottom: '15px', minHeight: '60px' }}>
                {community.description}
              </p>

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                fontSize: '14px',
                color: '#6b7280',
                marginBottom: '15px'
              }}>
                <span>📝 {community.post_count} posts</span>
                <span>✅ {community.approved_posts} approved</span>
              </div>

              <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '15px' }}>
                <span>👤 Created by {community.creator}</span>
              </div>

              <Link 
                to={`/?community=${community.id}`}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                View Posts
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Communities;