import request from 'supertest';
import { app } from '../index.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import Message from '../models/Message.js';
import ReadState from '../models/ReadState.js';
import jwt from 'jsonwebtoken';

const getToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' });

describe('Workspace Chat Message Tests', () => {
  let member, teammate, outsider, workspace, memberToken, teammateToken, outsiderToken;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/teamsync_test');
    await Promise.all([User.deleteMany({}), Workspace.deleteMany({}), Message.deleteMany({}), ReadState.deleteMany({})]);

    member = await User.create({ name: 'Sai', email: 'sai@chat.com', passwordHash: 'pwd12345' });
    teammate = await User.create({ name: 'Anu', email: 'anu@chat.com', passwordHash: 'pwd12345' });
    outsider = await User.create({ name: 'Out', email: 'out@chat.com', passwordHash: 'pwd12345' });
    memberToken = getToken(member._id);
    teammateToken = getToken(teammate._id);
    outsiderToken = getToken(outsider._id);

    workspace = await Workspace.create({
      name: 'Chat WS',
      ownerId: member._id,
      members: [{ userId: member._id, role: 'member' }, { userId: teammate._id, role: 'member' }],
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('Member can post and read messages', async () => {
    const postRes = await request(app)
      .post(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: '  Hello team!  ' });

    expect(postRes.statusCode).toBe(201);
    expect(postRes.body.text).toBe('Hello team!');
    expect(postRes.body.senderId.name).toBe('Sai');

    const getRes = await request(app)
      .get(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.length).toBe(1);
    expect(getRes.body[0].text).toBe('Hello team!');
  });

  it('Rejects empty or over-limit messages with 400', async () => {
    const emptyRes = await request(app)
      .post(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: '   ' });
    expect(emptyRes.statusCode).toBe(400);

    const longRes = await request(app)
      .post(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: 'a'.repeat(1001) });
    expect(longRes.statusCode).toBe(400);
  });

  it('Non-member gets 404 on GET and POST messages', async () => {
    const getRes = await request(app)
      .get(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(getRes.statusCode).toBe(404);

    const postRes = await request(app)
      .post(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ text: 'Sneaky message' });
    expect(postRes.statusCode).toBe(404);
  });

  it('Unread count increases after a message from another member and resets on read', async () => {
    await request(app)
      .post(`/api/workspaces/${workspace._id}/chat/read`)
      .set('Authorization', `Bearer ${teammateToken}`)
      .expect(200);

    const beforeList = await request(app).get('/api/workspaces').set('Authorization', `Bearer ${teammateToken}`);
    expect(beforeList.body.find((w) => w._id === workspace._id.toString()).unreadCount).toBe(0);

    await request(app)
      .post(`/api/workspaces/${workspace._id}/messages`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: 'Unread ping' })
      .expect(201);

    const afterMsgList = await request(app).get('/api/workspaces').set('Authorization', `Bearer ${teammateToken}`);
    expect(afterMsgList.body.find((w) => w._id === workspace._id.toString()).unreadCount).toBe(1);

    await request(app)
      .post(`/api/workspaces/${workspace._id}/chat/read`)
      .set('Authorization', `Bearer ${teammateToken}`)
      .expect(200);

    const afterReadList = await request(app).get('/api/workspaces').set('Authorization', `Bearer ${teammateToken}`);
    expect(afterReadList.body.find((w) => w._id === workspace._id.toString()).unreadCount).toBe(0);
  });
});
