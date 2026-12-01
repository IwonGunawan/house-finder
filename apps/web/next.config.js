//@ts-check
const { join } = require('node:path');

// In development the browser only talks to Next.js and `/api/*` is forwarded to
// the NestJS API, which is the single writer of the SQLite database. The web
// app never opens the database file itself. In Docker, Nginx routes `/api/` to
// the API directly, so this rewrite is only exercised by `npm run dev`.
// Next.js reads API_URL when it starts or builds.
const apiUrl = process.env.API_URL ?? 'http://localhost:3101';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server bundle for the Docker image. The tracing root is the
  // repository root so workspace libraries (@phf/shared-types) are included.
  output: 'standalone',
  outputFileTracingRoot: join(__dirname, '../../'),
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

module.exports = nextConfig;
