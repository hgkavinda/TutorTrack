const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    const isProd = process.env.NODE_ENV === 'production';

    if (isProd) {
        console.error(`[Error] ${err.name || 'Error'}: ${err.message}`);
    } else {
        console.log(err);
    }

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        error = new Error(`Resource not found with id of ${err.value}`);
        error.statusCode = 404;
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        error = new Error('Duplicate field value entered');
        error.statusCode = 400;
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map((val) => val.message);
        error = new Error(message);
        error.statusCode = 400;
    }

    // CORS rejection
    if (err.message === 'Not allowed by CORS') {
        error = new Error('Not allowed by CORS');
        error.statusCode = 403;
    }

    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        error: isProd && statusCode === 500 ? 'Server Error' : error.message || 'Server Error',
    });
};

module.exports = { errorHandler };
