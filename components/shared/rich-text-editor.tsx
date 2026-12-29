"use client";

import { useEffect, useRef } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading,
  Italic,
  List,
  ListOrdered,
  Minus,
  Underline,
} from "lucide-react";
import { plainTextLength, toEditorHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

interface RichTextEditorProps {
  /** HTML */
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: number;
  maxLength: number;
}

const TOOLS = [
  [
    { label: "Bold", icon: Bold, command: "bold" },
    { label: "Italic", icon: Italic, command: "italic" },
    { label: "Underline", icon: Underline, command: "underline" },
  ],
  [
    { label: "Align left", icon: AlignLeft, command: "justifyLeft" },
    { label: "Align center", icon: AlignCenter, command: "justifyCenter" },
    { label: "Align right", icon: AlignRight, command: "justifyRight" },
    { label: "Justify", icon: AlignJustify, command: "justifyFull" },
  ],
  [
    { label: "Bullet list", icon: List, command: "insertUnorderedList" },
    { label: "Numbered list", icon: ListOrdered, command: "insertOrderedList" },
    { label: "Heading", icon: Heading, command: "heading" },
    { label: "Horizontal line", icon: Minus, command: "insertHorizontalRule" },
  ],
];

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write something...",
  className,
  minHeight = 100,
  maxLength,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtml = useRef<string | null>(null);
  const length = plainTextLength(value);

  // Only write to the DOM when the value changed from outside, otherwise the caret would jump
  useEffect(() => {
    if (editorRef.current && value !== lastHtml.current) {
      editorRef.current.innerHTML = toEditorHtml(value);
      lastHtml.current = value;
    }
  }, [value]);

  // The browser keeps typed text in the DOM; React only receives the resulting HTML
  const emit = () => {
    const el = editorRef.current;
    if (!el) return;
    const isEmpty = !el.textContent?.trim() && !el.querySelector("hr,li");
    lastHtml.current = isEmpty ? "" : el.innerHTML;
    onChange(lastHtml.current);
  };

  const run = (command: string) => {
    editorRef.current?.focus();
    if (command === "heading") {
      const isHeading = document.queryCommandValue("formatBlock").toLowerCase() === "h3";
      document.execCommand("formatBlock", false, isHeading ? "div" : "h3");
    } else {
      document.execCommand(command);
    }
    emit();
  };

  const remaining = () => {
    const selected = window.getSelection()?.toString().length ?? 0;
    return maxLength - (editorRef.current?.textContent?.length ?? 0) + selected;
  };

  return (
    <div className={cn("space-y-1", className)}>
      <div className="border rounded-lg bg-white overflow-hidden focus-within:border-ring">
        <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b bg-gray-50 text-gray-600">
          {TOOLS.map((group, i) => (
            <div key={i} className="flex items-center gap-1">
              {i > 0 && <span className="w-px h-4 bg-gray-300 mx-1" />}
              {group.map(({ label, icon: Icon, command }) => (
                <button
                  key={command}
                  type="button"
                  title={label}
                  aria-label={label}
                  onMouseDown={(e) => e.preventDefault()} // keep the text selection
                  onClick={() => run(command)}
                  className="p-1 hover:bg-gray-200 rounded"
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="relative">
          {!value && (
            <p className="pointer-events-none absolute px-3 py-2 text-sm text-gray-400">{placeholder}</p>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label={placeholder}
            style={{ minHeight }}
            className="max-h-96 overflow-y-auto wrap-anywhere px-3 py-2 text-sm focus:outline-none [&_h3]:text-base [&_h3]:font-semibold [&_hr]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
            onInput={emit}
            onBeforeInput={(e) => {
              const text = (e.nativeEvent as InputEvent).data ?? "";
              if (text.length > remaining()) e.preventDefault();
            }}
            onPaste={(e) => {
              e.preventDefault();
              const text = e.clipboardData.getData("text/plain").slice(0, Math.max(0, remaining()));
              if (text) document.execCommand("insertText", false, text);
            }}
            onDrop={(e) => e.preventDefault()}
          />
        </div>
      </div>
      <p className={cn("text-right text-xs text-gray-400", length > maxLength && "text-red-500")}>
        {length} / {maxLength} characters
      </p>
    </div>
  );
}
