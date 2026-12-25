import env from '../config/env.js';

export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  if (!env.isProduction) {
    console.error(`[Error ${statusCode}] ${req.method} ${req.originalUrl} ->`, err.message);
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
};
