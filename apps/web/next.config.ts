import createNextIntlPlugin from 'next-intl/plugin'
import { hostingOrigin } from './lib/hosting'
const origin = hostingOrigin(process.env)
export default createNextIntlPlugin()({
  ...(origin ? { env: { WINELKAR_PUBLIC_ORIGIN: origin } } : {}),
  poweredByHeader: false,
  transpilePackages: ['@winelkar/validation'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), microphone=(), camera=()' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },
})
