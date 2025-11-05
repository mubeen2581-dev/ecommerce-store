/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@ecommerce/ui', '@ecommerce/types', '@ecommerce/sdk'],
};

module.exports = nextConfig;
