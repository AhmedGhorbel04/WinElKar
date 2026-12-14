import 'server-only'
import { appOrigin } from './settings'
// Read-only fixture preview. It never creates a session or loads application data.
export function previewEnabled() {
  return (
    process.env.DEMO_MODE === 'true' &&
    ['localhost', '127.0.0.1'].includes(new URL(appOrigin()).hostname)
  )
}
