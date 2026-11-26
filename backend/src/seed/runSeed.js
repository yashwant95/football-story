require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedFootballStories } = require('./seedData');

async function main() {
  const force = process.argv.includes('--force');
  await connectDB();
  const result = await seedFootballStories({ force });
  console.log('[Seed Result]', result);
  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
