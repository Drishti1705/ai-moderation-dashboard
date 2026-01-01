import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Navbar() {
  const { user, logout, isModerator } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={{
      backgroundColor: '#1f2937',
      padding: '1rem 2rem',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <div className="container" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          <Link to="/" style={{
            color: 'white',
            textDecoration: 'none',
            fontSize: '20px',
            fontWeight: 'bold'
          }}>
            Community Moderator
          </Link>
          
          {user && (
            <>
              <Link to="/" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                Posts
              </Link>
              <Link to="/communities" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                Communities
              </Link>
              {isModerator() && (
                <Link to="/moderation" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                  Moderation Queue
                </Link>
              )}
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {user ? (
            <>
              <span style={{ color: '#d1d5db' }}>
                {user.username} 
                <span style={{
                  marginLeft: '8px',
                  padding: '2px 8px',
                  backgroundColor: user.role === 'admin' ? '#dc2626' : user.role === 'moderator' ? '#2563eb' : '#6b7280',
                  borderRadius: '4px',
                  fontSize: '12px'
                }}>
                  {user.role}
                </span>
              </span>
              <button 
                onClick={handleLogout}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#374151',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                Login
              </Link>
              <Link to="/register" style={{ color: '#d1d5db', textDecoration: 'none' }}>
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;