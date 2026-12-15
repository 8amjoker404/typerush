import { useEffect } from 'react'
export function useViewport() {
  useEffect(() => {
    const viewport = window.visualViewport
    function resize() {
      const height = viewport?.height ?? window.innerHeight
      const root = document.documentElement
      // Use the actual keyboard opening when available, otherwise reserve 45%.
      const keyboardOpen = window.innerHeight - height > 100
      root.style.setProperty(
        '--phone-race',
        keyboardOpen ? height + 'px' : '55lvh',
      )
      root.style.setProperty('--screen-top', (viewport?.offsetTop ?? 0) + 'px')
      document.documentElement.style.setProperty(
        '--visible',
        (viewport?.height ?? window.innerHeight) + 'px',
      )
    }
    resize()
    viewport?.addEventListener('resize', resize)
    viewport?.addEventListener('scroll', resize)
    window.addEventListener('resize', resize)
    return () => {
      viewport?.removeEventListener('resize', resize)
      viewport?.removeEventListener('scroll', resize)
      window.removeEventListener('resize', resize)
    }
  }, [])
}
