"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  validateDescriptionContact,
  getDescriptionPlainTextLength,
  ContactValidationResult,
} from "@/lib/contactFilter";

/**
 * Checks if rich-text HTML content is effectively empty (e.g. "<p><br></p>").
 */
export const isRichTextEmpty = (html?: string): boolean => {
  if (!html) return true;
  const stripped = html
    .replace(/<(.|\n)*?>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return stripped.length === 0;
};

export interface ListingRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  restrictContactInfo?: boolean;
  onContactValidationChange?: (result: ContactValidationResult) => void;
  error?: string;
  className?: string;
}

/**
 * Rich-text description editor for Admin listing forms matching frontend Quill
 * toolbar, formatting, contact validation, maxLength clamping, and live counter.
 */
export default function ListingRichTextEditor({
  value,
  onChange,
  placeholder = "Provide detailed description...",
  maxLength,
  disabled = false,
  restrictContactInfo = false,
  onContactValidationChange,
  error,
  className = "",
}: ListingRichTextEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<any>(null);
  const lastHtmlRef = useRef<string>(value || "");
  const valueRef = useRef<string>(value || "");
  valueRef.current = value || "";
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const maxLengthRef = useRef<number | undefined>(maxLength);
  maxLengthRef.current = maxLength;

  const [isReady, setIsReady] = useState(false);

  const contactValidation = useMemo<ContactValidationResult | null>(() => {
    if (!restrictContactInfo) return null;
    return validateDescriptionContact(value);
  }, [restrictContactInfo, value]);

  useEffect(() => {
    if (restrictContactInfo && contactValidation && onContactValidationChange) {
      onContactValidationChange(contactValidation);
    }
  }, [restrictContactInfo, contactValidation, onContactValidationChange]);

  const isContactRestricted =
    restrictContactInfo && Boolean(contactValidation?.hasContact);
  const charCount = useMemo(() => getDescriptionPlainTextLength(value), [value]);

  // Initialize Quill client-side using the same toolbar/formats as frontend RichTextEditor
  useEffect(() => {
    let isMounted = true;
    let keyDownEl: HTMLElement | null = null;
    let keyDownHandler: ((e: KeyboardEvent) => void) | null = null;

    const initQuill = async () => {
      try {
        const QuillModule = await import("quill");
        const Quill = QuillModule.default;

        if (!isMounted || !containerRef.current) return;

        containerRef.current.innerHTML = "";
        const editorElement = document.createElement("div");
        containerRef.current.appendChild(editorElement);

        const toolbarOptions = [
          [{ header: [1, 2, 3, false] }],
          ["bold", "italic", "underline", "strike"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link", "clean"],
        ];

        const quill = new Quill(editorElement, {
          theme: "snow",
          placeholder,
          readOnly: disabled,
          formats: ["header", "bold", "italic", "underline", "strike", "list", "link"],
          modules: {
            // toolbar: toolbarOptions,
            toolbar: false,
          },
        });

        quillRef.current = quill;

        if (valueRef.current) {
          quill.clipboard.dangerouslyPasteHTML(valueRef.current);
          const initialHtml =
            typeof quill.getSemanticHTML === "function"
              ? quill.getSemanticHTML()
              : quill.root.innerHTML;
          lastHtmlRef.current = initialHtml;
        }

        // Prevent typing single printable characters when maxLength is already reached
        keyDownEl = quill.root;
        keyDownHandler = (e: KeyboardEvent) => {
          const limit = maxLengthRef.current;
          if (limit === undefined) return;
          if (e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) return;

          const plainLen = quill.getText().replace(/\n$/, "").length;
          const sel = quill.getSelection();
          const selectedLen = sel ? sel.length : 0;
          if (plainLen - selectedLen >= limit) {
            e.preventDefault();
          }
        };
        keyDownEl.addEventListener("keydown", keyDownHandler);

        quill.on("text-change", (_delta, _oldDelta, source) => {
          if (source !== "user") return;

          const limit = maxLengthRef.current;
          const plainText = quill.getText().replace(/\n$/, "");

          if (limit !== undefined && plainText.length > limit) {
            const sel = quill.getSelection();
            quill.deleteText(limit, plainText.length - limit, "silent");
            if (sel) {
              quill.setSelection(Math.min(sel.index, limit), 0, "silent");
            }
          }

          const finalPlain = quill.getText().trim();
          const rawHtml =
            typeof quill.getSemanticHTML === "function"
              ? quill.getSemanticHTML()
              : quill.root.innerHTML;
          const finalHtml = finalPlain.length === 0 ? "" : rawHtml;

          lastHtmlRef.current = finalHtml;
          onChangeRef.current(finalHtml);
        });

        if (isMounted) {
          setIsReady(true);
        }
      } catch (err) {
        console.error("Failed to initialize ListingRichTextEditor:", err);
      }
    };

    initQuill();

    return () => {
      isMounted = false;
      if (keyDownEl && keyDownHandler) {
        keyDownEl.removeEventListener("keydown", keyDownHandler);
      }
      if (quillRef.current) {
        quillRef.current.off("text-change");
        quillRef.current = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [placeholder]); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize external value updates (e.g. async load in Edit mode)
  useEffect(() => {
    const quill = quillRef.current;
    if (!quill) return;

    const currentHtml =
      typeof quill.getSemanticHTML === "function"
        ? quill.getSemanticHTML()
        : quill.root.innerHTML;
    const isCurrentlyEmpty = quill.getText().trim().length === 0;

    if (value !== lastHtmlRef.current) {
      lastHtmlRef.current = value || "";
      if (!value && isCurrentlyEmpty) {
        return;
      }
      if (value !== currentHtml) {
        const selection = quill.getSelection();
        quill.clipboard.dangerouslyPasteHTML(value || "");
        if (selection) {
          quill.setSelection(selection);
        }
      }
    }
  }, [value]);

  useEffect(() => {
    if (quillRef.current) {
      quillRef.current.enable(!disabled);
    }
  }, [disabled]);

  return (
    <div className={`listing-rich-text-wrapper space-y-1.5 ${className}`}>
      <div
        className={`w-full rounded-xl overflow-hidden border border-solid transition-all ${error
          ? "border-rose-400 bg-rose-50/20 focus-within:ring-2 focus-within:ring-rose-500"
          : isContactRestricted
            ? "border-amber-400 bg-amber-50/20 focus-within:ring-2 focus-within:ring-amber-500"
            : "bg-slate-50 border-slate-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-amber-500"
          } ${disabled ? "opacity-60 pointer-events-none" : ""}`}
      >
        {!isReady && (
          <div className="w-full h-36 flex items-center justify-center text-slate-400 text-xs gap-2">
            <span className="inline-block w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading editor...</span>
          </div>
        )}
        <div ref={containerRef} className={isReady ? "block" : "hidden"} />
      </div>

      {/* Live Character Counter */}
      {maxLength !== undefined && (
        <div className="flex items-center justify-end px-1">
          <span
            className={`text-xs font-medium tabular-nums ${charCount > maxLength
              ? "text-rose-600 font-semibold"
              : charCount >= maxLength
                ? "text-rose-600"
                : charCount >= Math.floor(maxLength * 0.9)
                  ? "text-amber-600"
                  : "text-slate-500"
              }`}
          >
            {charCount}/{maxLength}
          </span>
        </div>
      )}

      {/* Contact Restriction Warning Banner */}
      {isContactRestricted && (
        <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-0.5">
            <span className="font-semibold block text-amber-950">
              Contact Details Detected
            </span>
            <p className="text-amber-800 leading-relaxed">
              {contactValidation?.message}
            </p>
          </div>
        </div>
      )}

      {error && !isContactRestricted && (
        <p className="text-xs text-rose-600 pl-1">{error}</p>
      )}

      <style jsx global>{`
        .listing-rich-text-wrapper .ql-toolbar.ql-snow {
          border: none !important;
          border-bottom: 1px solid #cbd5e1 !important;
          background: transparent !important;
          padding: 8px 12px !important;
        }
        .listing-rich-text-wrapper .ql-container.ql-snow {
          border: none !important;
          background: transparent !important;
          font-family: inherit !important;
          font-size: 0.875rem !important;
          min-height: 120px !important;
        }
        .listing-rich-text-wrapper .ql-editor {
          min-height: 120px !important;
          max-height: 300px !important;
          overflow-y: auto !important;
          padding: 12px 14px !important;
          line-height: 1.6 !important;
          color: #0f172a !important;
        }
        .listing-rich-text-wrapper .ql-editor.ql-blank::before {
          color: #94a3b8 !important;
          font-style: normal !important;
          left: 14px !important;
          right: 14px !important;
        }
        .listing-rich-text-wrapper .ql-editor ul,
        .listing-rich-text-wrapper .ql-editor ol {
          padding-left: 1.5rem !important;
        }
        .listing-rich-text-wrapper .ql-editor ul {
          list-style-type: disc !important;
        }
        .listing-rich-text-wrapper .ql-editor ol {
          list-style-type: decimal !important;
        }
      `}</style>
    </div>
  );
}
