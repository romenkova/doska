import { EditorView } from "@codemirror/view"
import { isBlockedLinkUrl } from "@doska/markdown"

const APP_URL = /^(?!https?:)[a-z][a-z0-9+.-]*:\/\/\S+$/i

// lang-markdown's pasteURLAsLink only takes http(s), mailto and xmpp, and has no option to widen it.
export const pasteLink = EditorView.domEventHandlers({
  paste(event, view) {
    const { main } = view.state.selection
    const url = event.clipboardData?.getData("text/plain").trim() ?? ""
    if (main.empty || !APP_URL.test(url) || isBlockedLinkUrl(url)) return false

    const selected = view.state.sliceDoc(main.from, main.to)
    if (selected.includes("\n")) return false

    view.dispatch({
      changes: {
        from: main.from,
        to: main.to,
        insert: `[${selected}](${url})`,
      },
      userEvent: "input.paste",
      scrollIntoView: true,
    })
    return true
  },
})
