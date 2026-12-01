'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Moon, Palette, Sun, X } from 'lucide-react'
import {
  DEFAULT_MODE, DEFAULT_THEME, MODE_KEY, PORTAL_THEMES, THEME_KEY,
  type PortalMode, type PortalThemeId,
} from '@/lib/portalTheme'

/*
 * Day/night switch and theme picker for the portal sidebar. The boot script in
 * app/layout.tsx has already put the saved choice on <html>; this reads it from
 * there and writes changes back (attributes + localStorage).
 */

const EVENT = 'portal-theme-change'

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}
function stored(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
const savedTheme = (): PortalThemeId => {
  const t = stored(THEME_KEY)
  return (PORTAL_THEMES.some(x => x.id === t) ? t : DEFAULT_THEME) as PortalThemeId
}
const savedMode = (): PortalMode => (stored(MODE_KEY) === 'light' ? 'light' : 'dark')

const readTheme = () => (document.documentElement.getAttribute('data-portal-theme') as PortalThemeId | null) ?? savedTheme()
const readMode = () => {
  const m = document.documentElement.getAttribute('data-portal-mode')
  return m ? (m === 'light' ? 'light' : 'dark') as PortalMode : savedMode()
}

/**
 * Put the saved theme and mode back on <html> if they're missing. The boot script
 * sets them before paint, but React 19 clears <html>'s attributes whenever it
 * re-renders the root (for example on the way from the login page into the portal).
 */
function ensureAttributes() {
  const root = document.documentElement
  let changed = false
  if (!root.hasAttribute('data-portal-theme')) { root.setAttribute('data-portal-theme', savedTheme()); changed = true }
  if (!root.hasAttribute('data-portal-mode')) { root.setAttribute('data-portal-mode', savedMode()); changed = true }
  if (changed) window.dispatchEvent(new Event(EVENT))
}

function save(attr: 'data-portal-theme' | 'data-portal-mode', key: string, value: string) {
  const root = document.documentElement
  root.classList.add('portal-theme-switching')
  window.setTimeout(() => root.classList.remove('portal-theme-switching'), 320)
  root.setAttribute(attr, value)
  try { localStorage.setItem(key, value) } catch { /* private window: just don't remember */ }
  ensureAttributes() // the other attribute too, in case it went missing
  window.dispatchEvent(new Event(EVENT))
}

export default function ThemeControls() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME)
  const mode = useSyncExternalStore(subscribe, readMode, () => DEFAULT_MODE)
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Restore the attributes now, and again whenever something removes them.
  useLayoutEffect(() => {
    ensureAttributes()
    const observer = new MutationObserver(ensureAttributes)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-portal-theme', 'data-portal-mode'] })
    return () => observer.disconnect()
  }, [])

  // Another tab's change arrives as a storage event: re-apply it here too.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === THEME_KEY && e.newValue) document.documentElement.setAttribute('data-portal-theme', e.newValue)
      if (e.key === MODE_KEY && e.newValue) document.documentElement.setAttribute('data-portal-mode', e.newValue)
      if (e.key === THEME_KEY || e.key === MODE_KEY) window.dispatchEvent(new Event(EVENT))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      const t = e.target as Node
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const setMode = (m: PortalMode) => save('data-portal-mode', MODE_KEY, m)
  const setTheme = (id: PortalThemeId) => save('data-portal-theme', THEME_KEY, id)
  const current = PORTAL_THEMES.find(t => t.id === theme) ?? PORTAL_THEMES[0]

  const btn = 'flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-white/55 hover:text-white hover:bg-white/5 transition-colors'

  return (
    <>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')} className={btn}
          aria-label={mode === 'dark' ? 'Switch to day mode' : 'Switch to night mode'}
          title={mode === 'dark' ? 'Day mode' : 'Night mode'}>
          {mode === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          {mode === 'dark' ? 'Day' : 'Night'}
        </button>
        <button ref={buttonRef} type="button" onClick={() => setOpen(o => !o)} className={`${btn} flex-1`}
          aria-expanded={open} aria-haspopup="dialog">
          <Palette size={14} />
          <span className="truncate">{current.name}</span>
        </button>
      </div>

      {open && (
        <div ref={panelRef} role="dialog" aria-label="Choose a theme"
          className="fixed left-[15rem] bottom-4 z-50 w-80 bg-navy border border-white/15 rounded-xl shadow-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-white text-sm font-medium">Theme</p>
            <button type="button" onClick={() => setOpen(false)} className="text-white/40 hover:text-white" aria-label="Close">
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/5 rounded-lg mb-4">
            {(['light', 'dark'] as PortalMode[]).map(m => (
              <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs transition ${
                  mode === m ? 'bg-gold text-navy font-semibold' : 'text-white/60 hover:text-white'
                }`}>
                {m === 'light' ? <Sun size={13} /> : <Moon size={13} />}
                {m === 'light' ? 'Day' : 'Night'}
              </button>
            ))}
          </div>

          <div className="space-y-1 max-h-[60vh] overflow-y-auto">
            {PORTAL_THEMES.map(t => {
              const on = t.id === theme
              return (
                <button key={t.id} type="button" onClick={() => setTheme(t.id)} aria-pressed={on}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition ${
                    on ? 'bg-gold/15' : 'hover:bg-white/5'
                  }`}>
                  <span
                    className="w-7 h-7 rounded-full shrink-0 border border-white/15"
                    style={t.id === 'bedazzled'
                      ? { backgroundImage: 'url(/img/pinkback.jpg)', backgroundSize: '140px 70px', backgroundPosition: 'center' }
                      : t.id === 'pacgo'
                        ? { background: `linear-gradient(135deg, #0d2b45 50%, ${t.hue} 50%)` }
                        : { background: t.hue }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${on ? 'text-gold font-medium' : 'text-white'}`}>{t.name}</span>
                    <span className="block text-[0.7rem] text-white/40">{t.desc}</span>
                  </span>
                  {on && <Check size={15} className="text-gold shrink-0" />}
                </button>
              )
            })}
          </div>
          <p className="text-white/30 text-[0.7rem] mt-3">Saved on this computer only.</p>
        </div>
      )}
    </>
  )
}
