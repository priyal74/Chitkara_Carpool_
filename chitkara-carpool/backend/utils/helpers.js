const jwt = require('jsonwebtoken');

// Creates a signed JWT that contains only the user's id.
function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

// Turns "/uploads/profiles/a.jpg" into "http://host:5000/uploads/profiles/a.jpg"
function fileUrl(req, relativePath) {
  if (!relativePath) return '';
  return req.protocol + '://' + req.get('host') + relativePath;
}

// Escape user text before putting it into a RegExp (prevents regex injection).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { signToken, fileUrl, escapeRegex };

// Today's date as YYYY-MM-DD in the server's local time (rides store dates as plain strings).
function todayString() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

module.exports.todayString = todayString;
