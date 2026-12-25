import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { starterSettings } from './shared/cms/starter.js'

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** What search engines see before the site's own content has loaded. */
const { seo } = starterSettings()
const starterMeta = {
  name: 'starter-meta',
  transformIndexHtml: (html) =>
    html
      .replace('%SITE_TITLE%', () => escape(seo.title))
      .replace('%SITE_DESCRIPTION%', () => escape(seo.description)),
}

/** Serves admin.html for every /admin address, as the server and vercel.json do. */
const adminAddresses = (server) => {
  server.middlewares.use((req, res, next) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    if (/^\/admin(\/|$)/.test(pathname)) req.url = '/admin.html'
    next()
  })
}
const adminPage = { name: 'admin-page', configureServer: adminAddresses, configurePreviewServer: adminAddresses }

export default defineConfig(({ mode }) => {
  // Only PORT is read here; server secrets in .env never reach the client
  // bundle (Vite exposes VITE_* variables only).
  const { PORT } = loadEnv(mode, process.cwd(), 'PORT')
  // `vite` and `vite preview` forward /api to the Node API (npm run dev:api).
  const target = `http://localhost:${PORT || 5050}`
  const proxy = { '/api': { target }, '/sitemap.xml': { target }, '/robots.txt': { target } }

  return {
    plugins: [react(), tailwindcss(), starterMeta, adminPage],
    build: { rolldownOptions: { input: ['index.html', 'admin.html'] } },
    server: { proxy },
    preview: { proxy },
  }
})
