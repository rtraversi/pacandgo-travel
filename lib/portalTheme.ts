/**
 * Agent portal themes and day/night, saved per browser (localStorage).
 * Same theme set as the other portals (Light Blue … Bedazzled), with PAC and GO's
 * own navy and gold as the default. The hues are repeated in app/globals.css,
 * which does the actual colouring; keep the two lists in step.
 */

export type PortalMode = 'dark' | 'light'

export const PORTAL_THEMES = [
  { id: 'pacgo',     name: 'PAC and GO', desc: 'Navy and gold',                  hue: '#c9a84c' },
  { id: 'lightblue', name: 'Light Blue', desc: 'Calm daylight blue',             hue: '#4a80b8' },
  { id: 'sage',      name: 'Sage',       desc: 'Sage green',                     hue: '#42563e' },
  { id: 'navy',      name: 'Navy',       desc: 'Classic deep blue',              hue: '#0f4c81' },
  { id: 'teal',      name: 'Teal',       desc: 'Coastal teal',                   hue: '#1f7d84' },
  { id: 'brass',     name: 'Brass',      desc: 'Warm library brass',             hue: '#9a7420' },
  { id: 'rose',      name: 'Rose',       desc: 'Soft professional pink',         hue: '#be185d' },
  { id: 'bedazzled', name: 'Bedazzled',  desc: 'All the pink, all the sparkle',  hue: '#e91e8c' },
] as const

export type PortalThemeId = (typeof PORTAL_THEMES)[number]['id']

export const DEFAULT_THEME: PortalThemeId = 'pacgo'
export const DEFAULT_MODE: PortalMode = 'dark'
export const THEME_KEY = 'pacgo-portal-theme'
export const MODE_KEY = 'pacgo-portal-mode'

/**
 * Runs in <head> before the page paints, so the saved look applies with no
 * flash. Only sets two attributes on <html>; the CSS is scoped to the portal,
 * so on public pages they do nothing.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var ids=${JSON.stringify(PORTAL_THEMES.map(t => t.id))};var t=localStorage.getItem('${THEME_KEY}');if(ids.indexOf(t)<0)t='${DEFAULT_THEME}';var m=localStorage.getItem('${MODE_KEY}')==='light'?'light':'dark';d.setAttribute('data-portal-theme',t);d.setAttribute('data-portal-mode',m);}catch(e){}})();`
