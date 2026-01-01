import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, requireModerator = false }) {
  const { user, loading, isModerator } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (requireModerator && !isModerator()) {
    return <Navigate to="/" />;
  }

  return children;
}

export default ProtectedRoute;