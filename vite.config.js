/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Mirrors api/groq.js (the production Vercel Edge Function) so local
// `npm run dev` can hit the same relative /api/groq path without the Groq
// key ever reaching the browser.
function groqDevProxyPlugin(env) {
  return {
    name: 'groq-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/groq', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        const apiKey = env.GROQ_API_KEY
        if (!apiKey) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Missing GROQ_API_KEY in .env' }))
          return
        }

        let body = ''
        for await (const chunk of req) body += chunk

        try {
          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body,
          })

          res.statusCode = groqRes.status
          res.setHeader('Content-Type', groqRes.headers.get('content-type') || 'application/json')

          if (!groqRes.body) {
            res.end(await groqRes.text())
            return
          }
          const reader = groqRes.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(Buffer.from(value))
          }
          res.end()
        } catch (err) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: err.message }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '') // '' prefix = load all vars, not just VITE_*
  return {
    plugins: [react(), groqDevProxyPlugin(env)],
    test: {
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      globals: true,
    },
  }
})
