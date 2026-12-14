export function contentPolicy(
  nonce: string,
  development: boolean,
  backend?: string,
  tiles?: string,
) {
  const origins = new Set(["'self'"])
  if (backend) {
    const url = new URL(backend)
    origins.add(url.origin)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    origins.add(url.origin)
  }
  if (development) origins.add('ws://localhost:*')
  if (tiles) origins.add(new URL(tiles).origin)
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "script-src 'self' 'nonce-" +
      nonce +
      "' 'strict-dynamic'" +
      (development ? " 'unsafe-eval'" : ''),
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:" + (tiles ? ' ' + new URL(tiles).origin : ''),
    "worker-src 'self' blob:",
    'connect-src ' + [...origins].join(' '),
  ].join('; ')
}
