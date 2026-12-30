import { registerWindowIpc } from './windowIpc'
import { registerPreferencesIpc } from './preferencesIpc'
import { registerBackgroundIpc } from './backgroundIpc'
import { registerSystemIpc } from './systemIpc'
import { registerAiIpc } from './aiIpc'
import { registerAgentIpc } from './agentIpc'
import { registerAgentTownIpc } from './agentTownIpc'
import { registerTimeCoachIpc } from './timeCoachIpc'
import { registerHoverVideoIpc } from './hoverVideoIpc'
import { registerWallpaperIpc } from './wallpaperIpc'
import { registerCookieSyncIpc } from './cookieSyncIpc'
import { registerUpdateIpc } from './updateIpc'
import { registerCleanerIpc } from './cleanerIpc'
import { registerIdeaIpc } from './ideaIpc'
import { registerDuelIpc } from './duelIpc'
import { registerMeetingIpc } from './meetingIpc'

export function registerAllIpc(): void {
  registerDuelIpc()
  registerWindowIpc()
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
  registerAgentTownIpc()
  registerTimeCoachIpc()
  registerIdeaIpc()
  registerMeetingIpc()
}

export { setupWindowEvents } from './windowIpc'
export { setupTimeCoachEvents } from './timeCoachIpc'
export { setupAgentTownEvents } from './agentTownIpc'
