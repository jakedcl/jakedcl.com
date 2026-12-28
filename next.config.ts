import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stack icons are read from disk when a page is rebuilt (src/lib/stackIconFile.ts).
  outputFileTracingIncludes: { '/*': ['./public/stack-icons/*.svg'] },
  // /lab is a set of static pages in public/lab. Relative links inside the pieces need the
  // folder URL, so the bare /lab address serves the index page.
  async rewrites() {
    return [{ source: '/lab', destination: '/lab/index.html' }]
  },
  async headers() {
    return [
      {
        source: '/lab/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'dcldev.com' }],
        destination: 'https://www.jakedcl.com/work?client=1',
        statusCode: 302,
        basePath: false,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.dcldev.com' }],
        destination: 'https://www.jakedcl.com/work?client=1',
        statusCode: 302,
        basePath: false,
      },
      {
        source: '/projects',
        destination: '/work',
        permanent: true,
      },
      {
        source: '/projects/:slug*',
        destination: '/work/:slug*',
        permanent: true,
      },
      {
        source: '/admin',
        destination: '/studio',
        permanent: true,
      },
      {
        source: '/skills',
        destination: '/about#stack',
        permanent: true,
      },
      {
        source: '/skills/:path*',
        destination: '/about#stack',
        permanent: true,
      },
      {
        source: '/stack',
        destination: '/about#stack',
        permanent: true,
      },
      {
        source: '/stack/:path*',
        destination: '/about#stack',
        permanent: true,
      },
      {
        source: '/experience',
        destination: '/about',
        permanent: true,
      },
      {
        source: '/experience/:path*',
        destination: '/about',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        port: '',
        pathname: '/images/we7xgg1a/**',
      },
    ],
  },
};

export default nextConfig;
