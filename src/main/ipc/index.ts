import { registerWindowIpc } from './windowIpc'
import { registerSitePreviewIpc } from './sitePreviewIpc'
import { registerPreferencesIpc } from './preferencesIpc'
import { registerBackgroundIpc } from './backgroundIpc'
import { registerSystemIpc } from './systemIpc'
import { registerAiIpc } from './aiIpc'
import { registerTimeCoachIpc } from './timeCoachIpc'
import { registerHoverVideoIpc } from './hoverVideoIpc'
import { registerWallpaperIpc } from './wallpaperIpc'
import { registerCookieSyncIpc } from './cookieSyncIpc'

export function registerAllIpc(): void {
  registerWindowIpc()
  registerSitePreviewIpc()
  registerPreferencesIpc()
  registerBackgroundIpc()
  registerSystemIpc()
  registerHoverVideoIpc()
  registerWallpaperIpc()
  registerCookieSyncIpc()
  registerAiIpc()
  registerTimeCoachIpc()
}

export { setupWindowEvents } from './windowIpc'
export { setupSitePreview, hideSitePreview } from './sitePreviewIpc'
export { setupTimeCoachEvents } from './timeCoachIpc'
