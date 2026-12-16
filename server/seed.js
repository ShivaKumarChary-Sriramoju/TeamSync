import mongoose from 'mongoose';
import User from './models/User.js';
import Workspace from './models/Workspace.js';
import Board from './models/Board.js';
import Task from './models/Task.js';
import Comment from './models/Comment.js';
import Message from './models/Message.js';
import ReadState from './models/ReadState.js';
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([
    User.deleteMany({}), Workspace.deleteMany({}), Board.deleteMany({}),
    Task.deleteMany({}), Comment.deleteMany({}), Message.deleteMany({}), ReadState.deleteMany({})
  ]);

  const shiva = await User.create({ name: 'Shiva', email: 'shiva@example.com', passwordHash: 'Demo@1234' });
  const ravi = await User.create({ name: 'Ravi', email: 'ravi@example.com', passwordHash: 'Demo@1234' });
  const sai = await User.create({ name: 'Sai', email: 'sai@example.com', passwordHash: 'Demo@1234' });
  const anu = await User.create({ name: 'Anu', email: 'anu@example.com', passwordHash: 'Demo@1234' });

  const ws = await Workspace.create({
    name: 'College Project',
    ownerId: shiva._id,
    members: [
      { userId: shiva._id, role: 'admin' },
      { userId: ravi._id, role: 'manager' },
      { userId: sai._id, role: 'member' },
      { userId: anu._id, role: 'member' }
    ]
  });

  const columns = [
    { id: 'todo', name: 'To Do', order: 0 },
    { id: 'inprogress', name: 'In Progress', order: 1 },
    { id: 'done', name: 'Done', order: 2 }
  ];
  const board = await Board.create({ workspaceId: ws._id, title: 'Main Board', columns });

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const tasksData = [
    { title: 'Fix login redirect bug', columnId: 'todo', priority: 'high', assigneeId: shiva._id, dueDate: new Date(now + 2 * day), order: 0, description: 'Redirect user to previous page after successful login.' },
    { title: 'Design board columns', columnId: 'todo', priority: 'medium', assigneeId: ravi._id, dueDate: new Date(now + 4 * day), order: 1, description: 'Finalize column widths and card padding for Kanban layout.' },
    { title: 'Build notification dropdown', columnId: 'todo', priority: 'medium', assigneeId: anu._id, dueDate: new Date(now + 3 * day), order: 2, description: 'List recent unread chat and task assignment alerts in the header.' },
    { title: 'Write API tests', columnId: 'inprogress', priority: 'high', assigneeId: sai._id, dueDate: new Date(now - 1 * day), order: 0, description: 'Cover workspace permissions and task move operations.' },
    { title: 'Set up CI pipeline', columnId: 'inprogress', priority: 'medium', assigneeId: shiva._id, dueDate: new Date(now + 1 * day), order: 1, description: 'Configure GitHub Actions for automated linting and test runs.' },
    { title: 'Polish button hover states', columnId: 'inprogress', priority: 'low', assigneeId: anu._id, dueDate: new Date(now + 2 * day), order: 2, description: 'Add 150ms hover transitions and focus rings across cards.' },
    { title: 'Add role badges', columnId: 'done', priority: 'low', assigneeId: ravi._id, dueDate: new Date(now - 3 * day), order: 0, description: 'Display Admin, Manager, and Member tags on user avatars.' },
    { title: 'Implement task comments', columnId: 'todo', priority: 'medium', assigneeId: sai._id, dueDate: new Date(now + 5 * day), order: 3, description: 'Allow members to leave comments inside the task details drawer.' },
    { title: 'Configure cookie security', columnId: 'done', priority: 'high', assigneeId: shiva._id, dueDate: new Date(now - 2 * day), order: 1, description: 'Ensure sameSite: none and secure: true in production.' }
  ];

  const createdTasks = [];
  for (const t of tasksData) createdTasks.push(await Task.create({ ...t, boardId: board._id }));

  await Comment.create({
    taskId: createdTasks[0]._id, workspaceId: ws._id, userId: ravi._id,
    text: 'Reproduced on Chrome v120. Investigating session cookie timing.'
  });

  const min = 60 * 1000;
  await Message.insertMany([
    { workspaceId: ws._id, senderId: shiva._id, text: 'Morning team, let us review the sprint board before noon.', createdAt: new Date(now - 30 * min) },
    { workspaceId: ws._id, senderId: ravi._id, text: 'Assigned API tests to Sai and notification UI to Anu.', createdAt: new Date(now - 22 * min) },
    { workspaceId: ws._id, senderId: sai._id, text: 'Got it, working on the workspace RBAC and message tests now.', createdAt: new Date(now - 14 * min) },
    { workspaceId: ws._id, senderId: anu._id, text: 'Sounds good! Starting on the notification dropdown and button polish.', createdAt: new Date(now - 7 * min) },
    { workspaceId: ws._id, senderId: shiva._id, text: 'Great, ping here once the tests pass.', createdAt: new Date(now - 2 * min) },
  ]);

  process.stdout.write('Seed complete!\n');
  process.exit();
}
seed();
