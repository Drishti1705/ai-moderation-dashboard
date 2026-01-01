const permissions = {
  user: [
    'create_post',
    'edit_own_post',
    'delete_own_post',
    'flag_content',
    'view_posts'
  ],
  moderator: [
    'create_post',
    'edit_own_post',
    'delete_own_post',
    'flag_content',
    'view_posts',
    'review_flags',
    'moderate_content',
    'view_queue',
    'ban_users',
    'view_analytics'
  ],
  admin: ['all']
};

function checkPermission(requiredPermission) {
  return (req, res, next) => {
    const userRole = req.user.role;
    const userPermissions = permissions[userRole] || [];
    
    if (userPermissions.includes('all') || userPermissions.includes(requiredPermission)) {
      next();
    } else {
      res.status(403).json({ 
        error: 'Insufficient permissions',
        required: requiredPermission,
        userRole: userRole
      });
    }
  };
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role === role || req.user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ 
        error: 'Insufficient role',
        required: role,
        current: req.user.role
      });
    }
  };
}

module.exports = { checkPermission, requireRole, permissions };