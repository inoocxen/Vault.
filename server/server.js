const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initializeDb } = require('./db/database');
const dashboardRoutes = require('./routes/dashboard');
const walletsRoutes = require('./routes/wallets');
const transactionsRoutes = require('./routes/transactions');
const analyticsRoutes = require('./routes/analytics');
const goalsRoutes = require('./routes/goals');
const settingsRoutes = require('./routes/settings');
const loansRoutes = require('./routes/loans');

const app = express();
const PORT = process.env.PORT || 3000;

// Rate Limiting
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 300, // Limit each IP to 300 requests per windowMs
  message: { status: "error", message: "Too many requests from this IP, please try again after a minute." }
});

// Middleware
app.use(helmet());
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());
app.use('/api', limiter); // Apply to API routes only

// Initialize Database
const dbPath = process.env.DB_PATH || null;
initializeDb(dbPath).then(() => {
  console.log('Database initialized successfully.');

  // Mount Routes
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/wallets', walletsRoutes);
  app.use('/api/transactions', transactionsRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/goals', goalsRoutes);
  app.use('/api', settingsRoutes);
  app.use('/api/loans', loansRoutes);

  // Global Error Handler Middleware
  app.use((err, req, res, next) => {
    console.error(`[ERROR] ${err.message}`, err.stack);
    res.status(err.status || 500).json({
      status: "error",
      message: err.message || "Internal Server Error"
    });
  });

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
