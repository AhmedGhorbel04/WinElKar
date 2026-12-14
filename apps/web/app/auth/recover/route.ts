import { callback } from '@/lib/callback'
export function GET(request: Request) {
  return callback(request, '/account/reset')
}
