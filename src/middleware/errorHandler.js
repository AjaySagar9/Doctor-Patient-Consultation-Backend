export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Handle Prisma specific errors gracefully
  if (err.code === 'P2002') {
    statusCode = 400;
    message = 'Duplicate field value entered';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Resource not found in database';
  } else if (err.name === 'PrismaClientValidationError') {
    statusCode = 400;
    message = 'Invalid data or format provided';
  }

  // Prevent leaking stack traces in production
  const env = process.env.NODE_ENV || 'development';
  if (statusCode === 500 && env !== 'development') {
    message = 'Something went wrong on our end';
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(env === 'development' && { stack: err.stack })
  });
};
