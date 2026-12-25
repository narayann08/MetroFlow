/**
 * focus.ts: where the keyboard goes on after a button that is gone once it was pressed.
 */

/** To the heading of its panel, or the panel itself. Without this the browser starts again at the top of the page. */
export function goOnFromHeading(button: HTMLElement) {
  const panel = button.closest<HTMLElement>("[data-panel]")
  requestAnimationFrame(() => {
    if (document.activeElement !== document.body) return // the button is still there
    const heading = panel?.querySelector<HTMLElement>("h2[tabindex]") ?? panel
    heading?.focus({ preventScroll: true })
  })
}
