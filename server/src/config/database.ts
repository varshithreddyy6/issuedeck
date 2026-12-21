import mongoose from 'mongoose';
import { env } from './env';

/** Connect to MongoDB using the configured connection string. */
export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
  });
  return connection;
}

/** Gracefully close the MongoDB connection (used on shutdown and in tests). */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

/** Lightweight health information about the database connection. */
export function databaseState(): { connected: boolean; name?: string } {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    name: mongoose.connection.name,
  };
}
