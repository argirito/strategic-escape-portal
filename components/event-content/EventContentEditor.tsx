'use client'

import { useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TiptapImage from '@tiptap/extension-image'
import { Markdown } from 'tiptap-markdown'
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Pilcrow
} from 'lucide-react'
import { toast } from 'sonner'
import { uploadEventImage } from '@/lib/blob/uploadEventImage'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

// tiptap-markdown doesn't augment @tiptap/core's Storage type itself (see
// its index.d.ts, it only exports MarkdownStorage standalone), so
// editor.storage.markdown is untyped without this.
declare module '@tiptap/core' {
  interface Storage {
    markdown: {
      getMarkdown: () => string
    }
  }
}

const MAX_CONTENT_IMAGES = 3

type EventContentEditorProps = {
  value: string
  onChange: (markdown: string) => void
}

// Uncontrolled after mount on purpose, matching how title/description/
// imageUrl already work in ItineraryWizard.tsx (a useState seeded once from
// editingEvent, never re-synced from a later prop change): every wizard step
// transition in this app is a full navigation that remounts fresh, there's
// no case where `value` needs to be pushed back into an already-mounted
// editor, and doing so would fight the admin's own cursor position anyway.
export const EventContentEditor = ({ value, onChange }: EventContentEditorProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      TiptapImage,
      Markdown.configure({ html: false })
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.storage.markdown.getMarkdown())
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-sm max-w-none min-h-32 rounded-b-md border border-t-0 border-input bg-transparent px-3 py-2 focus:outline-none prose-img:my-2 prose-img:max-h-48 prose-img:w-auto prose-img:rounded-md prose-img:object-contain'
      }
    }
  })

  // isActive() only reflects mark/node state at whatever moment it's read,
  // toggling a mark on a collapsed cursor (about to type, no selection)
  // doesn't change the document, so onUpdate above never fires and this
  // component would otherwise only re-render (and re-read isActive) on the
  // next actual content change. useEditorState subscribes to transactions/
  // selection changes too, so the toolbar reflects a toggle immediately.
  const editorState = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            isBold: editor.isActive('bold'),
            isItalic: editor.isActive('italic'),
            isHeading2: editor.isActive('heading', { level: 2 }),
            isHeading3: editor.isActive('heading', { level: 3 }),
            isParagraph: editor.isActive('paragraph')
          }
        : null
  })

  const countContentImages = (): number => {
    if (!editor) return 0
    let count = 0
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'image') count += 1
    })
    return count
  }

  const handleInsertImageClick = () => {
    if (countContentImages() >= MAX_CONTENT_IMAGES) {
      toast.error(`You can only add up to ${MAX_CONTENT_IMAGES} images per event.`)
      return
    }
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Reset immediately so selecting the same file again still fires onChange.
    event.target.value = ''
    if (!file || !editor) return

    setIsUploading(true)
    const result = await uploadEventImage(file)
    setIsUploading(false)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    // Inserted at the current cursor position, not forced to the end of the
    // document, this is setImage's default behavior (requirement 8).
    editor.chain().focus().setImage({ src: result.url, alt: file.name }).run()
  }

  if (!editor) return null

  const imageLimitReached = countContentImages() >= MAX_CONTENT_IMAGES

  // Every formatting button below runs its command from onMouseDown itself,
  // not onClick. preventDefault() alone (leaving the command in onClick)
  // stops the *default* blur, but there's still a gap between mousedown and
  // click for something to shift the selection before the command runs,
  // and that gap is exactly where toggleHeading (a node-level swap, unlike
  // a mark toggle on a collapsed cursor) turned out to still misfire even
  // after preventDefault fixed Bold/Italic. Running the command directly in
  // onMouseDown, right after preventDefault(), closes that gap completely:
  // the editor never loses focus and the command applies to the exact
  // selection that was already there, in one step, for every button.
  const runCommand =
    (command: () => void) => (event: React.MouseEvent) => {
      event.preventDefault()
      command()
    }

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-1 rounded-t-md border border-input bg-muted/30 p-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editorState?.isBold ? 'default' : 'ghost'}
              size="icon-sm"
              aria-label="Bold"
              onMouseDown={runCommand(() =>
                editor.chain().focus().toggleBold().run()
              )}
            >
              <Bold className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Bold</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editorState?.isItalic ? 'default' : 'ghost'}
              size="icon-sm"
              aria-label="Italic"
              onMouseDown={runCommand(() =>
                editor.chain().focus().toggleItalic().run()
              )}
            >
              <Italic className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Italic</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editorState?.isHeading2 ? 'default' : 'ghost'}
              size="icon-sm"
              aria-label="Heading 2"
              onMouseDown={runCommand(() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              )}
            >
              <Heading2 className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Heading 2</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editorState?.isHeading3 ? 'default' : 'ghost'}
              size="icon-sm"
              aria-label="Heading 3"
              onMouseDown={runCommand(() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              )}
            >
              <Heading3 className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Heading 3</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editorState?.isParagraph ? 'default' : 'ghost'}
              size="icon-sm"
              aria-label="Normal paragraph"
              onMouseDown={runCommand(() =>
                editor.chain().focus().setParagraph().run()
              )}
            >
              <Pilcrow className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Normal paragraph</TooltipContent>
        </Tooltip>

        <div className="mx-1 h-5 w-px bg-border" />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Insert image"
              disabled={isUploading || imageLimitReached}
              onMouseDown={(event) => event.preventDefault()}
              onClick={handleInsertImageClick}
            >
              <ImagePlus className={cn('size-4', isUploading && 'animate-pulse')} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {imageLimitReached
              ? `Limit of ${MAX_CONTENT_IMAGES} images reached`
              : 'Insert image'}
          </TooltipContent>
        </Tooltip>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <EditorContent editor={editor} />
    </div>
  )
}
