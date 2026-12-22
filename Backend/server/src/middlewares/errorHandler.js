export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode
    || (error.name === 'ValidationError' || error instanceof SyntaxError ? 400 : 500);
  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    message: statusCode >= 500 && !error.statusCode
      ? 'Ocorreu um erro interno. Tente novamente.'
      : (error instanceof SyntaxError ? 'O corpo da solicitação contém JSON inválido.' : error.message),
  });
}
