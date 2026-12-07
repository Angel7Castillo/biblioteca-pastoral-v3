import React, { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from 'lucide-react';
import { sanitizeHtml } from '../utils/sanitize';

interface HomileticEditorProps {
  readonly content: string;
  readonly onChange: (html: string) => void;
  readonly placeholder?: string;
}

export const HomileticEditor: React.FC<HomileticEditorProps> = ({
  content,
  onChange,
  placeholder = 'Comienza a redactar tu bosquejo homilético (introducción, puntos principales, citas bíblicas, aplicación)...',
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
    ],
    content: sanitizeHtml(content),
    onUpdate: ({ editor: activeEditor }) => {
      onChange(activeEditor.getHTML());
    },
  });

  useEffect(() => {
    const clean = sanitizeHtml(content);
    if (editor && clean !== editor.getHTML()) {
      editor.commands.setContent(clean, { emitUpdate: false });
    }
  }, [content, editor]);

  if (!editor) return null;

  const btnClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-md p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
      active
        ? 'bg-blue-700 text-white'
        : 'text-stone-700 hover:bg-stone-200/70 dark:text-stone-200 dark:hover:bg-stone-700'
    }`;

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#0f172a]">
      <div
        role="toolbar"
        aria-label="Herramientas de formato homilético"
        className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-stone-50/80 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70"
      >
        <button
          type="button"
          aria-label="Título 1"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={btnClass(editor.isActive('heading', { level: 1 }))}
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Título 2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnClass(editor.isActive('heading', { level: 2 }))}
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Título 3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnClass(editor.isActive('heading', { level: 3 }))}
        >
          <Heading3 className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 w-px bg-stone-300 dark:bg-stone-600" />
        <button
          type="button"
          aria-label="Negrita"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnClass(editor.isActive('bold'))}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Cursiva"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnClass(editor.isActive('italic'))}
        >
          <Italic className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 w-px bg-stone-300 dark:bg-stone-600" />
        <button
          type="button"
          aria-label="Lista con viñetas"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnClass(editor.isActive('bulletList'))}
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Lista numerada"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnClass(editor.isActive('orderedList'))}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Cita bíblica"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnClass(editor.isActive('blockquote'))}
        >
          <Quote className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 w-px bg-stone-300 dark:bg-stone-600" />
        <button
          type="button"
          aria-label="Deshacer"
          onClick={() => editor.chain().focus().undo().run()}
          className={btnClass(false)}
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Rehacer"
          onClick={() => editor.chain().focus().redo().run()}
          className={btnClass(false)}
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>
      <div className="p-5 font-serif text-base text-stone-900 dark:text-stone-100">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};
