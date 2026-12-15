import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'WinElKar · وين الكار',
    short_name: 'WinElKar',
    description: 'Sfax · صفاقس · Transport',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#065f46',
    icons: [192, 512].map((n) => ({
      src: '/icon-' + n + '.png',
      sizes: n + 'x' + n,
      type: 'image/png',
      purpose: 'any',
    })),
  }
}
