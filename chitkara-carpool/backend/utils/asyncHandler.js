// Wraps an async controller so any thrown error / rejected promise goes to errorHandler.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
