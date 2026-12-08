const multer = require('multer');

// 404 for unknown /api routes
function notFound(req, res, next) {
  res.status(404).json({ success: false, message: 'Route not found: ' + req.method + ' ' + req.originalUrl });
}

// ONE place that turns every error into a clean JSON response.
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'ValidationError') {          // mongoose schema validation
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {         // bad ObjectId in the URL
    status = 400;
    message = 'Invalid id.';
  } else if (err.code === 11000) {               // unique index violated
    status = 409;
    message = 'This record already exists.';
  } else if (err instanceof multer.MulterError) { // upload problems
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 2 MB.' : err.message;
  } else if (!err.isOperational && status === 500) {
    console.error(err);                           // unexpected bug: log it, hide details from client
    message = 'Internal server error';
  }

  res.status(status).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
