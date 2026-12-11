"use client"

import Placeholder from "@tiptap/extension-placeholder"
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor as TiptapEditor,
} from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type EditorProps = {
  content: string
  onChange: (html: string, text: string) => void
}

type ToolbarAction = {
  label: string
  icon: LucideIcon
  /** The mark or node `editor.isActive` checks. */
  name: string
  run: (editor: TiptapEditor) => void
}

const TOOLBAR: ToolbarAction[] = [
  {
    label: "Bold",
    icon: Bold,
    name: "bold",
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    label: "Italic",
    icon: Italic,
    name: "italic",
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    label: "Bullet list",
    icon: List,
    name: "bulletList",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Numbered list",
    icon: ListOrdered,
    name: "orderedList",
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    label: "Quote",
    icon: Quote,
    name: "blockquote",
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
]

export const Editor = ({ content, onChange }: EditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Write your thoughts here...",
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          "min-h-[300px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 prose prose-sm dark:prose-invert max-w-none",
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML(), editor.getText())
    },
    immediatelyRender: false,
  })

  // Tiptap 3 doesn't re-render on every transaction, so `editor.isActive` read
  // during render goes stale. Subscribe to just the toolbar's active states.
  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(
        TOOLBAR.map(({ name }) => [name, editor?.isActive(name) ?? false])
      ),
  })

  if (!editor) {
    return null
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 rounded-md border bg-muted/50 p-1">
        {TOOLBAR.map(({ label, icon: Icon, name, run }) => (
          <Button
            key={name}
            type="button"
            variant="ghost"
            size="sm"
            aria-label={label}
            aria-pressed={active?.[name] ?? false}
            onClick={() => run(editor)}
            className={cn(active?.[name] && "bg-background shadow-sm")}
          >
            <Icon className="h-4 w-4" />
          </Button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
