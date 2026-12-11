import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@werunners/core'],
  poweredByHeader: false,
};

export default config;
