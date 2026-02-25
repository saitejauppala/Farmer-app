const jwt = require('jsonwebtoken');

const User = require('../models/User');
const ApiError = require('../utils/apiError');

const authMiddleware = async (req, _res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Authentication token is required'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub).select('-password');

    if (!user || !user.isActive) {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    req.user = user;
    return next();
  } catch (_error) {
    return next(new ApiError(401, 'Invalid or expired token'));
  }
};

module.exports = authMiddleware;
