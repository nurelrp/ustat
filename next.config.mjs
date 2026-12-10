/** @type {import('next').NextConfig} */
const nextConfig = {
  // Until requests, accounts and payments are built, the site opens straight on the founder's portfolio;
  // the platform landing (app/page.js) is kept but not reachable from "/".
  async redirects() {
    return [{ source: '/', destination: '/u/nurelveb', permanent: false }];
  },
};

export default nextConfig;
