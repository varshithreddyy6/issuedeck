import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';

/**
 * Server entry point: connect to MongoDB, start listening, and shut down
 * gracefully on SIGINT / SIGTERM.
 */
async function main(): Promise<void> {
  await connectDatabase();
  // eslint-disable-next-line no-console
  console.log(`✅ MongoDB connected (${env.MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')})`);

  const app = createApp();
  const server = app.listen(env.PORT, '0.0.0.0', () => {
    // eslint-disable-next-line no-console
    console.log(`🚀 IssueDeck API listening on http://localhost:${env.PORT} [${env.NODE_ENV}]`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received — shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    // Force-exit if something hangs.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('❌ Failed to start IssueDeck API:', error);
  process.exit(1);
});
