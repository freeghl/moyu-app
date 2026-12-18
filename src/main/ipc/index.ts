import { registerWindowIpc } from './windowIpc'
import { registerSitePreviewIpc } from './sitePreviewIpc'
import { registerPreferencesIpc } from './preferencesIpc'
import { registerBackgroundIpc } from './backgroundIpc'
import { registerSystemIpc } from './systemIpc'
import { registerAiIpc } from './aiIpc'
import { registerAgentIpc } from './agentIpc'
import { registerTimeCoachIpc } from './timeCoachIpc'
import { registerHoverVideoIpc } from './hoverVideoIpc'
import { registerWallpaperIpc } from './wallpaperIpc'
import { registerCookieSyncIpc } from './cookieSyncIpc'
import { registerUpdateIpc } from './updateIpc'
import { registerCleanerIpc } from './cleanerIpc'
import { registerIdeaIpc } from './ideaIpc'
import { registerDuelIpc } from './duelIpc'

export function registerAllIpc(): void {
  registerDuelIpc()
  registerWindowIpc()
  registerSitePreviewIpc()
  registerPreferencesIpc()
  registerBackgroundIpc()
  registerSystemIpc()
  registerHoverVideoIpc()
  registerWallpaperIpc()
  registerCookieSyncIpc()
  registerUpdateIpc()
  registerCleanerIpc()
  registerAiIpc()
  registerAgentIpc()
  registerTimeCoachIpc()
  registerIdeaIpc()
}

export { setupWindowEvents } from './windowIpc'
export { setupSitePreview, hideSitePreview } from './sitePreviewIpc'
export { setupTimeCoachEvents } from './timeCoachIpc'
