// npm run steam:smoke - read-only check against a running Steam client (PLAN 7.7, App ID 480).
// Prints the init result, language and server time; with Steam closed it prints "unavailable" and exits 0.
import { createRequire } from 'node:module'

const APP_ID = Number(process.env.IWBAM_STEAM_APP_ID) || 480
process.env.IWBAM_STEAM = 'real'

let line
try {
  const steam = createRequire(import.meta.url)('steamworks.js')
  const client = steam.init(APP_ID)
  const language = client.apps.currentGameLanguage()
  const serverTime = client.utils.getServerRealTime()
  line = `steam init ok (app ${APP_ID}) language=${language} serverTime=${serverTime} (${new Date(serverTime * 1000).toISOString()})`
} catch (err) {
  const reason = err instanceof Error ? err.message : String(err)
  line = `steam unavailable (app ${APP_ID}): ${reason}`
}
console.log(line)
process.exit(0)
