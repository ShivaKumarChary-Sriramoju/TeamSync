import request from 'supertest';
import { app } from '../index.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

describe('Auth Refresh Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/teamsync_test');
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('Returns 401 and clears cookie when refresh cookie belongs to a deleted user', async () => {
    const user = await User.create({ name: 'Ghost', email: 'ghost@example.com', passwordHash: 'pwd12345' });
    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    await User.findByIdAndDelete(user._id);

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${refreshToken}`]);

    expect(res.statusCode).toBe(401);
    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toMatch(/refreshToken=;/);
  });
});
