import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Components
import Navbar from './components/Layout/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import CreatePost from './pages/CreatePost';
import PostDetail from './pages/PostDetail';
import Communities from './pages/Communities';
import ModerationQueue from './pages/ModerationQueue';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/posts/:id" element={<PostDetail />} />
            <Route path="/communities" element={<Communities />} />

            {/* Protected Routes */}
            <Route 
              path="/create-post" 
              element={
                <ProtectedRoute>
                  <CreatePost />
                </ProtectedRoute>
              } 
            />

            {/* Moderator Routes */}
            <Route 
              path="/moderation" 
              element={
                <ProtectedRoute requireModerator={true}>
                  <ModerationQueue />
                </ProtectedRoute>
              } 
            />

            {/* 404 */}
            <Route 
              path="*" 
              element={
                <div className="container" style={{ marginTop: '50px' }}>
                  <div className="card text-center">
                    <h1>404 - Page Not Found</h1>
                    <p>The page you're looking for doesn't exist.</p>
                  </div>
                </div>
              } 
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;