export * from './lib/database.module.js';
export * from './lib/prisma.service.js';
export * from './lib/sqlite-path.js';
// Re-export the generated client so the API can use Prisma model types without
// reaching into the generated folder. The web app must never import this.
export * from './generated/prisma/client.js';
