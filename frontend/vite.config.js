import http from 'node:http'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, '')

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${env.PORT || 4000}`,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          // open a new connection to the backend for every request instead of reusing old ones.
          // a reused connection may already be closed by the backend (e.g. after it restarts),
          // which gave "read ECONNRESET" and made sign up / posting fail on the first click
          agent: new http.Agent({ keepAlive: false }),
        },
        '/socket.io': {
          target: `http://127.0.0.1:${env.PORT || 4000}`,
          changeOrigin: true,
          ws: true,
        },
      },
    },
  }
})
