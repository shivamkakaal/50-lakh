/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/donation',
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/donation',
        basePath: false,
        permanent: false,
      },
      {
        source: '/ledger',
        destination: '/donation/ledger',
        basePath: false,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
