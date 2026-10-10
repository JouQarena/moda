// Ignore unfilled placeholders like "<sb_secret_...>" so a half-filled vercel.env never switches on a broken integration.
for (const [k, v] of Object.entries(process.env)) if (typeof v === 'string' && /^\s*<.*>\s*$/.test(v)) delete process.env[k]
