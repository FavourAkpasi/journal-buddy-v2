import { beforeAll, describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen, waitFor } from "@tests/integration"

import { Editor } from "@/components/editor"

// The forms' tests mock the editor; this one runs the real Tiptap, so a
// Tiptap/ProseMirror upgrade that breaks it fails here.
describe("Editor", () => {
  // jsdom has no layout; ProseMirror measures the selection when it scrolls
  // it into view after a toolbar command.
  beforeAll(() => {
    const noRects = () => [] as unknown as DOMRectList
    const emptyRect = () => new DOMRect()
    Element.prototype.getClientRects ??= noRects
    Range.prototype.getClientRects ??= noRects
    Range.prototype.getBoundingClientRect ??= emptyRect
  })

  it("renders the entry's HTML", async () => {
    renderWithProviders(
      <Editor
        content="<p>Hello <strong>there</strong></p>"
        onChange={vi.fn()}
      />
    )

    expect(await screen.findByText("there")).toHaveProperty("tagName", "STRONG")
    expect(screen.getByRole("textbox")).toHaveAttribute(
      "contenteditable",
      "true"
    )
  })

  it("reports the new HTML and plain text when the toolbar changes it", async () => {
    const onChange = vi.fn()
    const { user } = renderWithProviders(
      <Editor content="<p>Hello</p>" onChange={onChange} />
    )

    const bulletList = await screen.findByRole("button", {
      name: "Bullet list",
    })
    expect(bulletList).toHaveAttribute("aria-pressed", "false")

    await user.click(bulletList)

    // StarterKit's TrailingNode keeps an empty paragraph after the list.
    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(
        "<ul><li><p>Hello</p></li></ul><p></p>",
        expect.stringContaining("Hello")
      )
    )
    expect(screen.getByRole("button", { name: "Bullet list" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("labels every toolbar button", async () => {
    renderWithProviders(<Editor content="" onChange={vi.fn()} />)

    for (const name of [
      "Bold",
      "Italic",
      "Bullet list",
      "Numbered list",
      "Quote",
    ]) {
      expect(await screen.findByRole("button", { name })).toBeInTheDocument()
    }
  })
})
