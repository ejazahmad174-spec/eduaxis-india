import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: '/student/government-jobs', destination: '/career-updates' },
      { source: '/student/study-materials/:path*', destination: '/study-materials/:path*' },
      { source: '/student/courses/:path*', destination: '/courses/:path*' },
      { source: '/student/mock-tests/:path*', destination: '/mock-tests/:path*' },
      { source: '/student/government-jobs/:path*', destination: '/career-updates/:path*' },
      { source: '/student/blogs/:path*', destination: '/blogs/:path*' },
      { source: '/student/current-affairs', destination: '/current-affairs' },
    ];
  },
};
export default nextConfig;
