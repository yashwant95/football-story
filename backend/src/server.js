require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const Story = require('./models/Story');
const { seedFootballStories } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  await connectDB();

  if (process.env.AUTO_SEED_IF_EMPTY !== 'false') {
    const count = await Story.countDocuments();
    if (count === 0) {
      console.log('[Seed] Database is empty — seeding football stories...');
      await seedFootballStories({ force: false });
      console.log('[Seed] Initial football stories seeded successfully.');
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Episode Football API listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Failed]', err);
  process.exit(1);
});
