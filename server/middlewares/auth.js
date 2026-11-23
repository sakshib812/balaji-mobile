/**
 * Balaji Mobile - Authentication Guard Middleware
 */

function requireAdminAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  
  if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  req.session.returnTo = req.originalUrl;
  return res.redirect('/admin/login');
}

module.exports = {
  requireAdminAuth
};
