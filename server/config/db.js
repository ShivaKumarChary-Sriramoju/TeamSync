import mongoose from 'mongoose';

let listenersAttached = false;

const connectDB = async () => {
  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => console.info('MongoDB reconnected'));
  }
  if (process.env.NODE_ENV === 'test') return;
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
  }
};

export default connectDB;
