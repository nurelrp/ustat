/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // photos and screenshots are uploaded through server actions (each image is limited to 3 MB)
    serverActions: { bodySizeLimit: '4mb' },
  },
  // nurelveb.vercel.app is the founder's personal address: it opens straight on the portfolio.
  // Every other address of the project shows the Ustat platform.
  async redirects() {
    return [{
      source: '/',
      has: [{ type: 'host', value: 'nurelveb.vercel.app' }],
      destination: '/u/nurelveb',
      permanent: false,
    }];
  },
};

export default nextConfig;
