const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const storyRoutes = require('./routes/storyRoutes');
const chapterRoutes = require('./routes/chapterRoutes');
const assetRoutes = require('./routes/assetRoutes');
const playerRoutes = require('./routes/playerRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serve uploaded & seed images statically
const publicDir = path.join(__dirname, '..', 'public');
app.use('/uploads', express.static(path.join(publicDir, 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'episode-football-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/stories', storyRoutes);
app.use('/api', chapterRoutes);
app.use('/api', assetRoutes);
app.use('/api/player', playerRoutes);
app.use('/api/uploads', uploadRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('[API Error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

module.exports = app;
