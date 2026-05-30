const express = require('express');
const cors = require('cors');
const { initializeDb } = require('./db/database');
const dashboardRoutes = require('./routes/dashboard');
const walletsRoutes = require('./routes/wallets');
const transactionsRoutes = require('./routes/transactions');
const analyticsRoutes = require('./routes/analytics');
const goalsRoutes = require('./routes/goals');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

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

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
