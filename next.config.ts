/* eslint-disable @typescript-eslint/no-require-imports */
const { withSentryConfig } = require('@sentry/nextjs');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  // Reduce experimental features
  experimental: {},
  // Optimize for lower resource usage
  poweredByHeader: false,
  generateEtags: false,
  // Allow dev origins for preview
  allowedDevOrigins: [
    ".space.z.ai",
    "localhost",
  ],
};

module.exports = withSentryConfig(nextConfig, {
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
