import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import { socketAuth, joinWorkspace } from '../sockets/index.js';

dotenv.config({ quiet: true });

const makeSocket = (token, userId) => ({
  handshake: { auth: token ? { token } : {} },
  userId,
  joined: [],
  join(room) {
    this.joined.push(room);
  },
});

describe('Socket.io Auth & Room Tests', () => {
  let member, outsider, workspace, memberToken;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/teamsync_test');
    await User.deleteMany({});
    await Workspace.deleteMany({});

    member = await User.create({ name: 'Member', email: 'mem@sock.com', passwordHash: 'pwd12345' });
    outsider = await User.create({ name: 'Outsider', email: 'out@sock.com', passwordHash: 'pwd12345' });
    memberToken = jwt.sign({ id: member._id }, process.env.JWT_SECRET, { expiresIn: '15m' });

    workspace = await Workspace.create({
      name: 'Socket WS',
      ownerId: member._id,
      members: [{ userId: member._id, role: 'admin' }],
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('Rejects handshake without valid JWT and accepts valid JWT', () => {
    const noTokenSocket = makeSocket(null);
    let err1 = null;
    socketAuth(noTokenSocket, (e) => { err1 = e; });
    expect(err1).toBeInstanceOf(Error);

    const validSocket = makeSocket(memberToken);
    let err2 = null;
    socketAuth(validSocket, (e) => { err2 = e; });
    expect(err2).toBeUndefined();
    expect(validSocket.userId).toBe(member._id.toString());
  });

  it('Non-member cannot join a workspace room', async () => {
    const socket = makeSocket(null, outsider._id.toString());
    let ackResult = null;
    const joined = await joinWorkspace(socket, workspace._id.toString(), (res) => { ackResult = res; });

    expect(joined).toBe(false);
    expect(ackResult).toEqual({ ok: false, message: 'Forbidden' });
    expect(socket.joined).toEqual([]);
  });

  it('Member can join a workspace room', async () => {
    const socket = makeSocket(null, member._id.toString());
    let ackResult = null;
    const joined = await joinWorkspace(socket, workspace._id.toString(), (res) => { ackResult = res; });

    expect(joined).toBe(true);
    expect(ackResult).toEqual({ ok: true });
    expect(socket.joined).toEqual([workspace._id.toString()]);
  });
});
