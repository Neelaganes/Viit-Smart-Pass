import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const THEME_STORAGE_KEY = 'viit_theme'
const WAVE_DURATION_MS = 580
const WAVE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'
const ThemeContext = createContext(null)

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore storage errors
  }
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

function applyThemeToDocument(nextTheme) {
  document.documentElement.setAttribute('data-theme', nextTheme)
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
  } catch {
    // ignore storage errors
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', nextTheme === 'dark' ? '#0A1120' : '#0B2C5D')
  }
}

function getWaveOrigin(origin) {
  const target =
    origin?.currentTarget instanceof Element
      ? origin.currentTarget
      : origin instanceof Element
        ? origin
        : document.querySelector('[data-theme-toggle]')

  if (target) {
    const rect = target.getBoundingClientRect()
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
  }

  if (typeof origin?.clientX === 'number' && typeof origin?.clientY === 'number') {
    return { x: origin.clientX, y: origin.clientY }
  }

  return { x: window.innerWidth - 40, y: 32 }
}

function getMaxRadius(x, y) {
  return Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
}

function runFallbackWave(nextTheme, x, y, endRadius, commitTheme) {
  const wave = document.createElement('div')
  const diameter = endRadius * 2
  wave.setAttribute('aria-hidden', 'true')
  wave.style.position = 'fixed'
  wave.style.left = `${x - endRadius}px`
  wave.style.top = `${y - endRadius}px`
  wave.style.width = `${diameter}px`
  wave.style.height = `${diameter}px`
  wave.style.borderRadius = '9999px'
  wave.style.pointerEvents = 'none'
  wave.style.zIndex = '9999'
  wave.style.backgroundColor = nextTheme === 'dark' ? '#0A1120' : '#F5F7FA'
  wave.style.transform = 'scale(0)'
  wave.style.transformOrigin = 'center center'
  wave.style.opacity = '0.92'
  document.body.appendChild(wave)

  const expand = wave.animate(
    [
      { transform: 'scale(0)', opacity: 0.92 },
      { transform: 'scale(1)', opacity: 0.92 },
    ],
    {
      duration: Math.round(WAVE_DURATION_MS * 0.72),
      easing: WAVE_EASING,
      fill: 'forwards',
    },
  )

  expand.finished
    .catch(() => {})
    .finally(() => {
      commitTheme(nextTheme)
      const fade = wave.animate([{ opacity: 0.92 }, { opacity: 0 }], {
        duration: 180,
        easing: 'ease-out',
        fill: 'forwards',
      })
      fade.finished
        .catch(() => {})
        .finally(() => {
          wave.remove()
        })
    })
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)
  const themeRef = useRef(theme)
  const activeTransitionRef = useRef(null)

  useEffect(() => {
    themeRef.current = theme
    applyThemeToDocument(theme)
  }, [theme])

  const commitTheme = useCallback((nextTheme) => {
    themeRef.current = nextTheme
    applyThemeToDocument(nextTheme)
    flushSync(() => {
      setThemeState(nextTheme)
    })
  }, [])

  const applyThemeWithWave = useCallback(
    (nextThemeOrUpdater, origin) => {
      const currentTheme = themeRef.current
      const nextTheme =
        typeof nextThemeOrUpdater === 'function'
          ? nextThemeOrUpdater(currentTheme)
          : nextThemeOrUpdater

      if (nextTheme !== 'dark' && nextTheme !== 'light') return
      if (nextTheme === currentTheme) return

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (typeof document === 'undefined' || prefersReducedMotion) {
        commitTheme(nextTheme)
        return
      }

      const { x, y } = getWaveOrigin(origin)
      const endRadius = getMaxRadius(x, y)

      if (typeof document.startViewTransition !== 'function') {
        runFallbackWave(nextTheme, x, y, endRadius, commitTheme)
        return
      }

      if (activeTransitionRef.current) {
        try {
          activeTransitionRef.current.skipTransition()
        } catch {
          // ignore transition skip errors
        }
      }

      const root = document.documentElement
      root.classList.add('theme-transitioning')

      const transition = document.startViewTransition(() => {
        commitTheme(nextTheme)
      })
      activeTransitionRef.current = transition

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: WAVE_DURATION_MS,
              easing: WAVE_EASING,
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        .catch(() => {
          // ignore aborted transitions
        })

      transition.finished
        .catch(() => {
          // ignore aborted transitions
        })
        .finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null
            root.classList.remove('theme-transitioning')
          }
        })
    },
    [commitTheme],
  )

  const setTheme = useCallback(
    (nextTheme, origin) => {
      applyThemeWithWave(nextTheme, origin)
    },
    [applyThemeWithWave],
  )

  const toggleTheme = useCallback(
    (origin) => {
      applyThemeWithWave((prev) => (prev === 'dark' ? 'light' : 'dark'), origin)
    },
    [applyThemeWithWave],
  )

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
