import '@testing-library/jest-dom/vitest'

// jsdom doesn't implement scrolling.
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}
// jsdom doesn't scroll elements; this goes straight to the place a smooth scroll would end.
Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
  if (typeof options === 'object' && options.top !== undefined) this.scrollTop = options.top
} as Element['scrollTo']
