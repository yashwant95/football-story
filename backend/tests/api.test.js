const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

const app = require('../src/app');
const { seedFootballStories } = require('../src/seed/seedData');

let mongod;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedFootballStories({ force: true });
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('GET /api/stories returns seeded football stories with chapter counts', async () => {
  const res = await request(app).get('/api/stories?published=true');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.stories));
  assert.equal(res.body.stories.length, 2);
  const wembley = res.body.stories.find((s) => s.slug.includes('wembley'));
  assert.ok(wembley);
  assert.equal(wembley.chapterCount, 3);
});

test('Admin can create a full story -> chapter -> nodes and mobile can play it', async () => {
  // 1. Create Story
  const storyRes = await request(app)
    .post('/api/stories')
    .send({
      title: 'Champions League Rookie',
      subtitle: 'Custom Admin Created Story',
      isPublished: true,
      protagonistConfig: { defaultName: 'Kiran', defaultJerseyNumber: 7 },
    });
  assert.equal(storyRes.status, 201);
  const storyId = storyRes.body.story._id;

  // 2. Create Character
  const charRes = await request(app)
    .post('/api/characters')
    .send({
      storyId,
      name: 'Kiran',
      role: 'Protagonist',
      avatarUrl: '/uploads/seed/char_alex.jpg',
    });
  assert.equal(charRes.status, 201);

  // 3. Create Chapter
  const chRes = await request(app)
    .post(`/api/stories/${storyId}/chapters`)
    .send({
      title: 'Kickoff in Milan',
      ticketCost: 0,
      rewardDiamonds: 25,
      createStarterNode: false,
    });
  assert.equal(chRes.status, 201);
  const chapterId = chRes.body.chapter._id;

  // 4. Add Scene Nodes
  const n1 = await request(app)
    .post(`/api/chapters/${chapterId}/nodes`)
    .send({
      nodeKey: 'start_1',
      order: 1,
      type: 'dialogue',
      speakerCharacterId: charRes.body.character._id,
      text: 'San Siro is roaring, {{playerName}}!',
      nextNodeKey: 'end_1',
    });
  assert.equal(n1.status, 201);

  await request(app).put(`/api/chapters/${chapterId}`).send({ startNodeKey: 'start_1' });

  // 5. Fetch play payload
  const playRes = await request(app).get(`/api/chapters/${chapterId}/play`);
  assert.equal(playRes.status, 200);
  assert.equal(playRes.body.nodes.length, 1);
  assert.equal(playRes.body.characters.length, 1);
  assert.equal(playRes.body.chapter.startNodeKey, 'start_1');
});

test('Player progress, diamond spend, and chapter completion flow', async () => {
  const storiesRes = await request(app).get('/api/stories');
  const story = storiesRes.body.stories[0];
  const detailRes = await request(app).get(`/api/stories/${story._id}`);
  const firstChapter = detailRes.body.chapters[0];

  const startRes = await request(app)
    .post(`/api/player/test-user-1/stories/${story._id}/start`)
    .send({ customProtagonistName: 'Yashwant', jerseyNumber: 11 });
  assert.equal(startRes.status, 200);
  assert.equal(startRes.body.save.customProtagonistName, 'Yashwant');
  assert.equal(startRes.body.player.diamonds, 60);

  // Spend 15 diamonds on premium choice
  const spendRes = await request(app)
    .post(`/api/player/test-user-1/stories/${story._id}/spend`)
    .send({ type: 'diamonds', amount: 15, unlockKey: 'c1_top_corner' });
  assert.equal(spendRes.status, 200);
  assert.equal(spendRes.body.player.diamonds, 45);

  // Re-spending same unlockKey should not double-charge
  const respRes = await request(app)
    .post(`/api/player/test-user-1/stories/${story._id}/spend`)
    .send({ type: 'diamonds', amount: 15, unlockKey: 'c1_top_corner' });
  assert.equal(respRes.body.alreadyUnlocked, true);
  assert.equal(respRes.body.player.diamonds, 45);

  // Complete chapter and earn reward
  const compRes = await request(app)
    .post(`/api/player/test-user-1/stories/${story._id}/complete-chapter`)
    .send({ chapterId: firstChapter._id, rewardDiamonds: 15, bonusDiamonds: 5 });
  assert.equal(compRes.status, 200);
  assert.equal(compRes.body.earnedDiamonds, 20);
  assert.equal(compRes.body.player.diamonds, 65);
});
