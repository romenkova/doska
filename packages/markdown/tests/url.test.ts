import { describe, expect, it } from "vitest"
import { imageSource, isBlockedLinkUrl, linkUrl } from "../src/ast/url"

describe("linkUrl", () => {
  it("keeps links to other apps", () => {
    expect(linkUrl("obsidian://open?vault=Notes&file=Inbox")).toBe(
      "obsidian://open?vault=Notes&file=Inbox"
    )
    expect(linkUrl("zotero://select/library/items")).toBe(
      "zotero://select/library/items"
    )
    expect(linkUrl("msteams:/l/chat")).toBe("msteams:/l/chat")
    expect(linkUrl("tel:123")).toBe("tel:123")
  })

  it("keeps web, relative and fragment links", () => {
    expect(linkUrl("https://doska.sh")).toBe("https://doska.sh")
    expect(linkUrl("mailto:a@b.c")).toBe("mailto:a@b.c")
    expect(linkUrl("/boards/1")).toBe("/boards/1")
    expect(linkUrl("#top")).toBe("#top")
  })

  it("prefixes a bare domain with https", () => {
    expect(linkUrl("example.com/docs")).toBe("https://example.com/docs")
  })

  it("blanks blocked schemes", () => {
    for (const url of [
      "javascript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<b>x</b>",
      "file:///etc/hosts",
      "blob:https://x/1",
      "search-ms:query=x",
      "search:query=x",
      "smb://host/share",
      "afp://host/share",
      "hcp://system/x",
      "shell:startup",
    ])
      expect(linkUrl(url)).toBe("")
  })

  it("blanks every ms- scheme", () => {
    expect(linkUrl("ms-msdt:/id x")).toBe("")
    expect(linkUrl("ms-word:ofe|u|https://x/a.docx")).toBe("")
    expect(linkUrl("ms-settings:")).toBe("")
  })

  it("blanks blocked schemes however they are spelled", () => {
    expect(linkUrl("JavaScript:alert(1)")).toBe("")
    expect(linkUrl("java\tscript:alert(1)")).toBe("")
    expect(linkUrl("java\nscript:alert(1)")).toBe("")
    expect(linkUrl(" javascript:alert(1)")).toBe("")
    expect(linkUrl("\u0001javascript:alert(1)")).toBe("")
  })

  it("only reads a scheme before any path, query or hash", () => {
    expect(isBlockedLinkUrl("/notes/javascript:x")).toBe(false)
    expect(isBlockedLinkUrl("?q=file:x")).toBe(false)
    expect(isBlockedLinkUrl("#ms-word:x")).toBe(false)
  })
})

describe("imageSource", () => {
  it("still only takes web images", () => {
    expect(imageSource("https://x/a.png")).toEqual({
      kind: "url",
      url: "https://x/a.png",
    })
    expect(imageSource("obsidian://x/a.png")).toEqual({ kind: "url", url: "" })
  })
})
