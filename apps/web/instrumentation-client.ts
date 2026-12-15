import { z } from 'zod'

// Use Zod's interpreter from startup so validation never probes eval under our CSP.
z.config({ jitless: true })
