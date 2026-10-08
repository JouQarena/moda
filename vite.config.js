import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins:[react()], server:{ host:'0.0.0.0', allowedHosts:true, watch:{ ignored:['**/server/**','**/cms/**'] }, proxy:{ '/api':{ target:'http://127.0.0.1:8787', configure:(p) => p.on('proxyReq', (pr, req) => pr.setHeader('x-forwarded-host', req.headers.host)) }, '/uploads':'http://127.0.0.1:8787' } } })
