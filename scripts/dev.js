// Runs API + Vite together.
import { spawn } from 'node:child_process'
const run = (cmd, args) => spawn(cmd, args, { stdio: 'inherit', shell: true })
const procs = [run('node', ['server/run.js']), run('npx', ['vite', '--host', '0.0.0.0', '--port', '5173'])]
const stop = () => { procs.forEach((p) => p.kill()); process.exit() }
process.on('SIGINT', stop); process.on('SIGTERM', stop)
