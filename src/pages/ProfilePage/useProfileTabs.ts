import { useLayoutEffect, useRef } from 'react'

export function useProfileTabs(tab: string, enabled = true) {
  const tabsRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const nav = tabsRef.current
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!enabled || !nav || !active) return

    // Scroll only the tab strip, preserving the page's vertical position.
    function reveal(container: HTMLElement, link: HTMLElement) {
      const bounds = container.getBoundingClientRect()
      const item = link.getBoundingClientRect()
      if (item.left < bounds.left) container.scrollLeft += item.left - bounds.left
      else if (item.right > bounds.right) container.scrollLeft += item.right - bounds.right
    }

    const update = () => reveal(nav, active)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    for (const link of nav.children) observer.observe(link)
    return () => observer.disconnect()
  }, [tab, enabled])

  return tabsRef
}
