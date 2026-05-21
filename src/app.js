'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const requestLogger = require('./middleware/requestLogger');
const rateLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');
const response = require('./utils/response');

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Performance
app.use(compression());

// Body parsing
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging & rate limiting
app.use(requestLogger);
app.use(rateLimiter);

// Trust proxy (for deployments behind load balancer / nginx)
app.set('trust proxy', 1);

// Routes
app.use('/api', routes);

// 404
app.use((req, res) => {
  response.error(res, 'Route not found', 404);
});

// Error handling (must be last)
app.use(errorHandler);

module.exports = app;
