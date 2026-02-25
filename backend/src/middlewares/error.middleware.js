const ApiError = require('../utils/apiError');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

const errorHandler = (error, _req, res, _next) => {
  if (error.code === 11000) {
    return res.status(409).json({
      message: 'Duplicate resource detected.',
      details: error.keyValue,
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      message: 'Invalid identifier format.',
    });
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  if (process.env.NODE_ENV !== 'production') {
    return res.status(statusCode).json({
      message,
      details: error.details || null,
      stack: error.stack,
    });
  }

  return res.status(statusCode).json({
    message,
    details: error.details || null,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
