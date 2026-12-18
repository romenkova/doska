import { attachmentKeyFromSrc } from "../attachment-src"

const SAFE_PROTOCOL = /^(https?|ircs?|mailto|xmpp)$/i

const BLOCKED_LINK_PROTOCOL = new RegExp(
  "^(" +
    [
      "javascript",
      "vbscript",
      "data",
      "file",
      "blob",
      "search-ms",
      "search",
      "smb",
      "afp",
      "hcp",
      "shell",
      "ms-.*",
    ].join("|") +
    ")$",
  "i"
)

function normalizeUrl(url: string): string {
  // eslint-disable-next-line no-control-regex
  return url.replace(/[\t\n\r]/g, "").replace(/^[\x00-\x20]+/, "")
}

function urlScheme(url: string): string | null {
  const colon = url.indexOf(":")
  if (colon < 0) return null

  // A colon after any of these is part of the path/query/hash, not a scheme.
  for (const char of ["/", "?", "#"]) {
    const index = url.indexOf(char)
    if (index > -1 && colon > index) return null
  }

  return url.slice(0, colon)
}

/**
 * Blanks URLs whose scheme isn't known-safe, leaving relative and fragment
 * URLs alone. Ported from react-markdown's `defaultUrlTransform`, which the web
 * renderer used to get for free — both platforms need it now, and neither can
 * depend on a DOM library to provide it.
 */
export function sanitizeUrl(url: string): string {
  const scheme = urlScheme(url)
  if (scheme === null) return url
  return SAFE_PROTOCOL.test(scheme) ? url : ""
}

export function isBlockedLinkUrl(url: string): boolean {
  const scheme = urlScheme(normalizeUrl(url))
  return scheme !== null && BLOCKED_LINK_PROTOCOL.test(scheme)
}

const BARE_DOMAIN = /^[\w-]+(\.[\w-]+)+(?=[/?#]|$)/

export function linkUrl(url: string): string {
  if (isBlockedLinkUrl(url)) return ""
  if (!BARE_DOMAIN.test(url)) return url
  return `https://${url}`
}

export type ImageSource =
  { kind: "attachment"; key: string } | { kind: "url"; url: string }

export function imageSource(url: string | undefined): ImageSource {
  const key = attachmentKeyFromSrc(url)
  if (key !== null) return { kind: "attachment", key }
  return { kind: "url", url: sanitizeUrl(url ?? "") }
}
