// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json) and handled by the same router as local dev.
import { handle } from '../server/index.js'
export const config = { maxDuration: 30 }
export default function handler(req, res) { return handle(req, res) }
