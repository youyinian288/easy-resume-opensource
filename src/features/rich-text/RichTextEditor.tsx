import React, { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import { ListKit } from "@tiptap/extension-list";
import TextAlign from "@tiptap/extension-text-align";
import { FontSize, TextStyle } from "@tiptap/extension-text-style";
import Underline from "@tiptap/extension-underline";
import { SpacePreserver } from "@/features/rich-text/extensions/spacePreserver";
import { RichTextToolbar } from "@/features/rich-text/RichTextToolbar";
import {
  hasMeaningfulRichTextContent,
  normalizeLinkHref,
  stripLegacyRichTextClasses,
  stripTrailingListParagraph,
} from "@/shared/utils/richTextHtml";
import { cn } from "@/shared/utils/formatters";
import "@/styles/tiptap.scss";

export interface RichTextEditorProps {
  content?: string;
  onChange: (content: string) => void;
  placeholder?: string;
  onPolish?: () => void;
}

function sanitizeEditorHtml(html?: string): string {
  return stripTrailingListParagraph(stripLegacyRichTextClasses(html));
}

function buildEditorExtensions() {
  return [
    StarterKit.configure({
      bulletList: false,
      orderedList: false,
      listItem: false,
      listKeymap: false,
      link: false,
      underline: false,
      heading: { levels: [1, 2, 3] },
    }),
    ListKit.configure({
      bulletList: {},
      orderedList: {},
      listItem: {},
      listKeymap: {},
      taskItem: false,
      taskList: false,
    }),
    TextAlign.configure({
      types: ["heading", "paragraph"],
      alignments: ["left", "center", "right", "justify"],
    }),
    TextStyle,
    FontSize,
    Underline,
    Color,
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: "https",
      HTMLAttributes: {
        target: "_blank",
        rel: "noopener noreferrer",
      },
      isAllowedUri: (url, ctx) =>
        ctx.defaultValidate(url) && Boolean(normalizeLinkHref(url)),
      shouldAutoLink: (url) => Boolean(normalizeLinkHref(url)),
    }),
    Highlight.configure({ multicolor: true }),
    SpacePreserver,
  ];
}

function RichTextEditorInner({
  content = "",
  placeholder = "",
  onChange,
  onPolish,
}: RichTextEditorProps) {
  const initialHtml = useMemo(() => sanitizeEditorHtml(content), []);
  const syncedHtmlRef = useRef(initialHtml);
  const latestOnChangeRef = useRef(onChange);
  latestOnChangeRef.current = onChange;

  const [emptyState, setEmptyState] = useState(
    !hasMeaningfulRichTextContent(content)
  );

  const extensions = useMemo(buildEditorExtensions, []);
  const editorProps = useMemo(
    () => ({
      attributes: {
        class: cn(
          "tiptap max-w-none min-h-[150px] px-4 py-3 focus:outline-none",
          "text-neutral-900 dark:text-foreground"
        ),
      },
    }),
    []
  );

  const editor = useEditor({
    extensions,
    content: initialHtml,
    editorProps,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    onUpdate: ({ editor: instance }) => {
      const normalized = sanitizeEditorHtml(instance.getHTML());
      setEmptyState((prev) => (prev === instance.isEmpty ? prev : instance.isEmpty));

      if (normalized === syncedHtmlRef.current) {
        return;
      }
      syncedHtmlRef.current = normalized;
      latestOnChangeRef.current(normalized);
    },
  });

  useEffect(() => {
    if (!editor) return;

    const targetHtml = sanitizeEditorHtml(content);
    if (targetHtml === syncedHtmlRef.current) {
      return;
    }

    const currentHtml = sanitizeEditorHtml(editor.getHTML());
    if (targetHtml !== currentHtml) {
      editor.commands.setContent(targetHtml, { emitUpdate: false });
    }

    syncedHtmlRef.current = targetHtml;
    setEmptyState((prev) => (prev === editor.isEmpty ? prev : editor.isEmpty));
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border shadow-sm",
        "border-gray-100 bg-card dark:border-border dark:bg-card"
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <RichTextToolbar editor={editor} onPolish={onPolish} />
      <div className="relative">
        {placeholder && emptyState && (
          <div className="pointer-events-none absolute left-4 top-3 text-sm text-muted-foreground">
            {placeholder}
          </div>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

const RichTextEditor = React.memo(RichTextEditorInner);
export default RichTextEditor;
