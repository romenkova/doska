import "@remote-dom/core/polyfill"

// What React needs beyond Remote DOM's window, from @remote-dom/react/polyfill,
// copied because that package still peers on React 18.
class HTMLIFrameElement extends HTMLElement {}

class CSSStyleDeclaration {
  getPropertyValue() {
    return undefined
  }
  removeProperty() {}
  setProperty() {}
  get cssText() {
    return ""
  }
  set cssText(_css: string) {}
}

function defineGlobal(name: string, value: unknown) {
  const descriptor = { value, configurable: true }
  Object.defineProperty(window, name, descriptor)
  Object.defineProperty(globalThis, name, descriptor)
}

defineGlobal("HTMLIFrameElement", HTMLIFrameElement)
defineGlobal("location", globalThis.location ?? { protocol: "https:" })
defineGlobal("navigator", globalThis.navigator ?? { userAgent: "" })

const STYLE = Symbol("style")
Object.defineProperty(Element.prototype, "style", {
  configurable: true,
  get(this: Element & { [STYLE]?: CSSStyleDeclaration }) {
    this[STYLE] ??= new CSSStyleDeclaration()
    return this[STYLE]
  },
})
