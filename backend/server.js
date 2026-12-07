require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const seedFaculty = require('./scripts/seed');

const app = express();

// Connect DB then seed faculty account and run security initialization
connectDB().then(() => {
  seedFaculty();
  const { initializeSecurity } = require('./config/sonarInit');
  initializeSecurity();
});

// Security & parsing middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

// Serve generated PDFs and raw JSON reports as static files
app.use('/reports', express.static(process.env.REPORT_DIR || path.join(__dirname, 'sonarReport')));

// Health check
app.get('/health', (req, res) =>
  res.json({ status: 'ok', service: 'CodeQuality API', timestamp: new Date() })
);

// API Routes
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/lms',     require('./routes/lms'));
app.use('/api',         require('./routes/submission'));
app.use('/api/student', require('./routes/student'));
app.use('/api/faculty', require('./routes/faculty'));

// 404
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 CodeQuality Backend running on port ${PORT}`);
});
