const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads');
const seedDir = path.join(uploadDir, 'seed');
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(seedDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.png').toLowerCase();
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// POST /api/uploads
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({
    url,
    filename: req.file.filename,
    size: req.file.size,
  });
});

// GET /api/uploads - list available media assets (seed + custom uploads)
router.get('/', (req, res) => {
  const files = [];
  const scan = (dir, prefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(png|jpe?g|webp|gif|svg)$/i.test(entry.name)) {
        files.push({
          name: entry.name,
          url: `${prefix}/${entry.name}`,
          isSeed: prefix.includes('/seed'),
        });
      }
    }
  };
  scan(seedDir, '/uploads/seed');
  scan(uploadDir, '/uploads');
  res.json({ files });
});

module.exports = router;
