"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExt from "@tiptap/extension-link";
import ImageExt from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo,
  Redo,
} from "lucide-react";

interface TipTapEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function TipTapEditor({
  value,
  onChange,
  placeholder = "खबर का विस्तृत विवरण यहाँ लिखें...",
}: TipTapEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      LinkExt.configure({ openOnClick: false }),
      ImageExt,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "min-h-[260px] px-4 py-3 text-sm leading-relaxed focus:outline-none article-prose",
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="min-h-[300px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 text-xs text-[var(--text-muted)]">
        Loading TipTap editor...
      </div>
    );
  }

  const addLink = () => {
    const url = window.prompt("Enter HTTPS URL:");
    if (!url) return;
    if (!url.startsWith("https://") && !url.startsWith("http://") && !url.startsWith("/")) {
      window.alert("Only http://, https://, or relative / URLs are allowed.");
      return;
    }
    editor.chain().focus().setLink({ href: url }).run();
  };

  return (
    <div className="overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)]">
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1.5">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`rounded p-1.5 ${editor.isActive("bold") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`rounded p-1.5 ${editor.isActive("italic") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`rounded p-1.5 ${editor.isActive("heading", { level: 2 }) ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Heading 2"
        >
          <Heading2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`rounded p-1.5 ${editor.isActive("heading", { level: 3 }) ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Heading 3"
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`rounded p-1.5 ${editor.isActive("bulletList") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Bullet List"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`rounded p-1.5 ${editor.isActive("orderedList") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Ordered List"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`rounded p-1.5 ${editor.isActive("blockquote") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Quote"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={`rounded p-1.5 ${editor.isActive("link") ? "bg-[var(--accent-crimson)] text-white" : "hover:bg-[var(--bg-surface)]"}`}
          title="Add Link"
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </button>
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={() => editor.chain().focus().undo().run()} className="rounded p-1.5 hover:bg-[var(--bg-surface)]" title="Undo">
            <Undo className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor.chain().focus().redo().run()} className="rounded p-1.5 hover:bg-[var(--bg-surface)]" title="Redo">
            <Redo className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
