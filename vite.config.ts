/// <reference types="vitest/config" />
import { Readable } from 'node:stream'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Local stand-in for Vercel Functions: `npm run dev` answers /api/* with the
 * same handlers Vercel runs. Server-only variables from .env are loaded into
 * the dev server's process.env; they never reach the browser bundle (only
 * VITE_-prefixed variables do, and none are used).
 */
function devApi(): Plugin {
  const routes: Record<string, string> = { '/api/extract-recipe': '/server/handleExtract.ts' }
  return {
    name: 'crumbs-dev-api',
    apply: 'serve',
    config(_, { mode }) {
      const env = loadEnv(mode, process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0] ?? ''
        const module = routes[path]
        if (!module) return next()
        try {
          const { handleExtract } = (await server.ssrLoadModule(module)) as { handleExtract: (r: Request) => Promise<Response> }
          const headers = new Headers()
          for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') headers.set(key, value)
          }
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
          const request = new Request(`http://localhost${req.url}`, {
            method: req.method,
            headers,
            body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
            duplex: 'half', // Node's fetch needs this for streamed bodies.
          } as RequestInit)
          const response = await handleExtract(request)
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          server.config.logger.error(`[dev-api] ${String(error)}`)
          res.statusCode = 500
          res.end('Dev API error')
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
})
