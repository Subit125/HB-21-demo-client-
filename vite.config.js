import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Stamp each production build with a unique version, and publish it as its own
// small, always-fresh file in the build output. The running app compares its
// own baked-in version against this file periodically — if a tab has been open
// since before a newer version was deployed, it detects the mismatch and
// reloads itself instead of silently continuing to run stale, possibly buggy
// code indefinitely (see App.jsx's update-check effect).
const buildVersion = String(Date.now())
function versionFilePlugin() {
  return {
    name: 'write-version-file',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: buildVersion })
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), versionFilePlugin()],
  define: {
    __APP_BUILD_VERSION__: JSON.stringify(buildVersion)
  },
  server: {
    proxy: {
      // Proxy Azure Table Storage requests → avoids CORS & HTTP/HTTPS mismatch
      '/azure-table': {
        target: 'https://hbplusstorage.table.core.windows.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/azure-table/, ''),
        secure: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy Error for Azure Table:', err);
          });
        }
      },
      // Proxy Azure Blob Storage requests
      '/azure-blob': {
        target: 'https://hbplusstorage.blob.core.windows.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/azure-blob/, ''),
        secure: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy Error for Azure Blob:', err);
          });
        }
      },
    },
  },
})
