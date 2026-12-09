import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA_DIR = fileURLToPath(new URL('./src/data', import.meta.url))

// يخدم ملفات src/data كما هي على /data/*.json في التطوير، وينسخها لـ dist/data في البناء،
// عشان المحتوى يتقرأ وقت التشغيل ويتغيّر من غير ما نعيد البناء.
function stageDataPlugin() {
  return {
    name: 'refaq-stage-data',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const name = decodeURIComponent((req.url || '').split('?')[0]).replace(/^\/+/, '')
        const file = path.join(DATA_DIR, name)
        if (!file.startsWith(DATA_DIR) || !name.endsWith('.json') || !fs.existsSync(file)) return next()
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        fs.createReadStream(file).pipe(res)
      })
    },
    writeBundle(options) {
      const out = path.join(options.dir || 'dist', 'data')
      fs.mkdirSync(out, { recursive: true })
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (f.endsWith('.json')) fs.copyFileSync(path.join(DATA_DIR, f), path.join(out, f))
      }
    }
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? process.env.BASE || '/refaq/' : '/',
  plugins: [react(), stageDataPlugin()],
  build: { outDir: 'dist' }
}))
