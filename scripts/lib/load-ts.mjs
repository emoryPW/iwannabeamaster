// loadTs(entry): load a TypeScript module through Vite's SSR loader with the repo aliases (for node scripts).
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { aliases, buildDefines, root } from './aliases.mjs'

/**
 * @param {string} entry path of a .ts module, absolute or relative to the repo root
 * @returns {Promise<Record<string, unknown>>} the module's exports
 */
export async function loadTs(entry) {
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'silent',
    appType: 'custom',
    resolve: { alias: aliases },
    define: buildDefines(),
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] }
  })
  try {
    return await server.ssrLoadModule(resolve(root, entry))
  } finally {
    await server.close()
  }
}
