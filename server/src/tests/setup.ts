import { existsSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Deterministic test environment. Must be set before any app module is
// imported (setup files run before each test file's imports resolve).
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/issuedeck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-key-for-automated-tests';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';

/**
 * Test setup: boots an ephemeral MongoDB (mongodb-memory-server) and connects
 * Mongoose to it. When the MONGODB_SYSTEM_BINARY env var points at a local
 * mongod binary, that binary is used; otherwise mongodb-memory-server
 * downloads a compatible one automatically.
 *
 * Each test file starts from a clean database (collections dropped between
 * tests) so tests are independent and order-agnostic.
 */

const LOCAL_MONGOD = process.env.MONGOMS_SYSTEM_BINARY ?? '/home/user/tools/mongodb/bin/mongod';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  if (existsSync(LOCAL_MONGOD)) {
    process.env.MONGOMS_SYSTEM_BINARY = LOCAL_MONGOD;
  }
  // Generous startup timeout: slow/loaded CI machines can take longer than
  // the 10s default to boot a mongod instance.
  mongod = await MongoMemoryServer.create({
    instance: { startupTimeout: 60_000 },
  });
  const uri = mongod.getUri('issuedeck_test');
  await mongoose.connect(uri);
}, 90_000);

beforeEach(async () => {
  // Wipe all collections between tests for isolation.
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});
