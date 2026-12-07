/** @type {import('next').NextConfig} */
const nextConfig = {
  // fonts read at runtime by the booking-link preview card
  // fonts the signed-agreement PDF is set in
  outputFileTracingIncludes: {
    '/book/[slug]/*': ['./assets/og/**'],
    '/c/[code]/*': ['./assets/og/**'],
    '/sign/[token]': ['./assets/fonts/**'],
    '/sign/[token]/*': ['./assets/fonts/**'],
    '/documents/[id]/*': ['./assets/fonts/**'],
    // Diana reads the printed labels on a form added from the chat (any page can host the chat).
    '/**': ['./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'],
    // The resource guides, served only to a valid 30-day access token.
    '/resources/download/[slug]': ['./assets/resources/**'],
  },
  // The old Vercel address forwards to the real site (API routes excluded so crons and webhooks keep working).
  // Only on the live deployment, so preview links stay viewable.
  async redirects() {
    if (process.env.VERCEL_ENV !== 'production') return []
    return [
      {
        source: '/:path((?!api/).*)',
        has: [{ type: 'host', value: '(?<sub>.+)\\.vercel\\.app' }],
        destination: 'https://www.marvberry.com/:path',
        permanent: true,
      },
    ]
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '6mb',
    },
  },
}
export default nextConfig
