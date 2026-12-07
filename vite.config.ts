import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localApiDevPlugin(): Plugin {
  return {
    name: 'bodyverse-local-api-dev',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      if (env.GROQ_API_KEY && !process.env.GROQ_API_KEY) {
        process.env.GROQ_API_KEY = env.GROQ_API_KEY
      }
      if (env.GROQ_MODEL && !process.env.GROQ_MODEL) {
        process.env.GROQ_MODEL = env.GROQ_MODEL
      }

      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (!req.url || req.url === '/') {
          try {
            const mod = await server.ssrLoadModule('/api/chat.ts')
            await mod.default(req, res)
          } catch {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              fallback: true,
              code: 'DEV_API_ERROR',
              message: 'Local API handler encountered an error. Using local fallback mentor.',
            }))
          }
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiDevPlugin()],
})
