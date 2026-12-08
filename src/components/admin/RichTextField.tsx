import React, { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Heading3,
  Quote,
  Link2,
  CornerDownLeft,
  Eraser,
  Eye,
  Edit3,
} from 'lucide-react';
import { FormattedText } from '../common/FormattedText.tsx';
import { sanitizeRichLinkUrl, stripRichFormatting } from '../../utils/richText.ts';

interface RichTextFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  required?: boolean;
  rows?: number;
  helperText?: string;
  previewInline?: boolean;
}

export const RichTextField: React.FC<RichTextFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  rows = 2,
  helperText,
  previewInline = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState<string | null>(null);
  const savedSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const restoreSelection = (start: number, end: number) => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const applyInlineWrap = (marker: string, fallbackPlaceholder: string) => {
    if (previewMode) setPreviewMode(false);
    const el = textareaRef.current;
    const text = value || '';
    const start = el ? el.selectionStart ?? text.length : text.length;
    const end = el ? el.selectionEnd ?? text.length : text.length;
    const selected = text.slice(start, end);

    // Toggle off if already wrapped cleanly inside or outside selection
    const mLen = marker.length;
    if (
      selected.length >= mLen * 2 &&
      selected.startsWith(marker) &&
      selected.endsWith(marker)
    ) {
      const inner = selected.slice(mLen, selected.length - mLen);
      const next = text.slice(0, start) + inner + text.slice(end);
      onChange(next);
      restoreSelection(start, start + inner.length);
      return;
    }

    if (
      start >= mLen &&
      text.slice(start - mLen, start) === marker &&
      text.slice(end, end + mLen) === marker
    ) {
      const next = text.slice(0, start - mLen) + selected + text.slice(end + mLen);
      onChange(next);
      restoreSelection(start - mLen, end - mLen);
      return;
    }

    const inner = selected || fallbackPlaceholder;
    const inserted = `${marker}${inner}${marker}`;
    const next = text.slice(0, start) + inserted + text.slice(end);
    onChange(next);
    restoreSelection(start + mLen, start + mLen + inner.length);
  };

  const applyLinePrefix = (mode: 'ul' | 'ol' | 'heading' | 'quote') => {
    if (previewMode) setPreviewMode(false);
    const el = textareaRef.current;
    const text = value || '';
    const start = el ? el.selectionStart ?? text.length : text.length;
    const end = el ? el.selectionEnd ?? text.length : text.length;

    const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const rawLineEnd = text.indexOf('\n', end);
    const lineEnd = rawLineEnd === -1 ? text.length : rawLineEnd;

    const blockSlice = text.slice(lineStart, lineEnd);
    const lines = blockSlice ? blockSlice.split('\n') : [''];

    const stripExistingBlockPrefix = (line: string) =>
      line
        .replace(/^\s*(?:[-•*]|\u2022)\s+/, '')
        .replace(/^\s*\d+[.)]\s+/, '')
        .replace(/^\s*#{1,3}\s+/, '')
        .replace(/^\s*>\s?/, '');

    const allAlreadyMatch = lines.every((l) => {
      if (mode === 'ul') return /^\s*(?:[-•*]|\u2022)\s+/.test(l);
      if (mode === 'ol') return /^\s*\d+[.)]\s+/.test(l);
      if (mode === 'heading') return /^\s*#{1,3}\s+/.test(l);
      return /^\s*>\s?/.test(l);
    });

    const transformed = lines.map((line, idx) => {
      const clean = stripExistingBlockPrefix(line);
      if (allAlreadyMatch) return clean;
      if (mode === 'ul') return `- ${clean}`;
      if (mode === 'ol') return `${idx + 1}. ${clean}`;
      if (mode === 'heading') return `### ${clean}`;
      return `> ${clean}`;
    });

    const joined = transformed.join('\n');
    const next = text.slice(0, lineStart) + joined + text.slice(lineEnd);
    onChange(next);
    restoreSelection(lineStart, lineStart + joined.length);
  };

  const insertLineBreak = () => {
    if (previewMode) setPreviewMode(false);
    const el = textareaRef.current;
    const text = value || '';
    const start = el ? el.selectionStart ?? text.length : text.length;
    const end = el ? el.selectionEnd ?? text.length : text.length;
    const next = text.slice(0, start) + '\n' + text.slice(end);
    onChange(next);
    restoreSelection(start + 1, start + 1);
  };

  const handleOpenLinkPopover = () => {
    if (previewMode) setPreviewMode(false);
    const el = textareaRef.current;
    const text = value || '';
    const start = el ? el.selectionStart ?? text.length : text.length;
    const end = el ? el.selectionEnd ?? text.length : text.length;
    savedSelectionRef.current = { start, end };
    const selected = text.slice(start, end).trim();
    setLinkLabel(selected);
    setLinkUrl('https://');
    setLinkError(null);
    setLinkPopoverOpen((prev) => !prev);
  };

  const handleApplyLink = () => {
    const safeUrl = sanitizeRichLinkUrl(linkUrl);
    if (!safeUrl) {
      setLinkError('Enter a valid https://, http://, or /path URL.');
      return;
    }
    const cleanLabel = (linkLabel || 'Link').replace(/[[\]()]/g, '').trim() || 'Link';
    const text = value || '';
    const { start, end } = savedSelectionRef.current;
    const inserted = `[${cleanLabel}](${safeUrl})`;
    const next = text.slice(0, start) + inserted + text.slice(end);
    onChange(next);
    setLinkPopoverOpen(false);
    setLinkError(null);
    restoreSelection(start + inserted.length, start + inserted.length);
  };

  const handleClearFormatting = () => {
    if (previewMode) setPreviewMode(false);
    const el = textareaRef.current;
    const text = value || '';
    const start = el ? el.selectionStart ?? 0 : 0;
    const end = el ? el.selectionEnd ?? 0 : 0;
    if (end > start) {
      const selected = text.slice(start, end);
      const stripped = stripRichFormatting(selected, { preserveNewlines: true });
      const next = text.slice(0, start) + stripped + text.slice(end);
      onChange(next);
      restoreSelection(start, start + stripped.length);
    } else {
      const stripped = stripRichFormatting(text, { preserveNewlines: true });
      onChange(stripped);
      restoreSelection(0, stripped.length);
    }
  };

  const btnCls =
    'p-1.5 rounded-lg text-[#33222C] hover:text-[#A64B3C] hover:bg-[#FCF3E2] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A64B3C]';

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block font-bold text-[#1E1419]">
          {label} {required && '*'}
        </label>
        <button
          type="button"
          onClick={() => setPreviewMode((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#A64B3C] bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] transition-colors cursor-pointer"
        >
          {previewMode ? (
            <>
              <Edit3 className="w-3 h-3" />
              <span>Edit Text</span>
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </>
          )}
        </button>
      </div>

      <div className="rounded-xl border border-[#E8C9C1] bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#A64B3C]/30 transition-shadow">
        {/* Formatting Toolbar */}
        <div
          role="toolbar"
          aria-label={`${label} formatting toolbar`}
          className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 bg-[#FAF5F0] border-b border-[#E8C9C1]/75"
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineWrap('**', 'bold text')}
            title="Bold (**text**)"
            aria-label="Bold"
            className={btnCls}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineWrap('*', 'italic text')}
            title="Italic (*text*)"
            aria-label="Italic"
            className={btnCls}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineWrap('__', 'underlined text')}
            title="Underline (__text__)"
            aria-label="Underline"
            className={btnCls}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineWrap('~~', 'strikethrough')}
            title="Strikethrough (~~text~~)"
            aria-label="Strikethrough"
            className={btnCls}
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-[#E8C9C1] mx-1" aria-hidden="true" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyLinePrefix('heading')}
            title="Subheading (### Heading)"
            aria-label="Subheading"
            className={btnCls}
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyLinePrefix('ul')}
            title="Bullet List (- item)"
            aria-label="Bullet list"
            className={btnCls}
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyLinePrefix('ol')}
            title="Numbered List (1. item)"
            aria-label="Numbered list"
            className={btnCls}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyLinePrefix('quote')}
            title="Quote (> quote)"
            aria-label="Quote"
            className={btnCls}
          >
            <Quote className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-[#E8C9C1] mx-1" aria-hidden="true" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleOpenLinkPopover}
            title="Insert Link ([text](https://...))"
            aria-label="Insert link"
            className={`${btnCls} ${linkPopoverOpen ? 'bg-[#FCF3E2] text-[#A64B3C]' : ''}`}
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={insertLineBreak}
            title="Insert Line Break"
            aria-label="Insert line break"
            className={btnCls}
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClearFormatting}
            title="Clear Formatting"
            aria-label="Clear formatting"
            className={btnCls}
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Inline Link Inserter */}
        {linkPopoverOpen && !previewMode && (
          <div className="px-3 py-2.5 bg-[#FFFDFB] border-b border-[#E8C9C1]/75 space-y-2 text-[11px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Link label (e.g. Size Guide)"
                className="px-2.5 py-1.5 bg-white border border-[#E8C9C1] rounded-lg text-[#1E1419]"
              />
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  setLinkError(null);
                }}
                placeholder="https://... or /collections"
                className="px-2.5 py-1.5 bg-white border border-[#E8C9C1] rounded-lg text-[#1E1419] font-mono"
              />
            </div>
            {linkError && <p className="text-red-700 font-semibold">{linkError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLinkPopoverOpen(false);
                  setLinkError(null);
                }}
                className="px-2.5 py-1 bg-white border border-[#D5C2BB] rounded-lg font-bold text-[#33222C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyLink}
                className="px-3 py-1 bg-[#A64B3C] text-white rounded-lg font-bold cursor-pointer"
              >
                Insert Link
              </button>
            </div>
          </div>
        )}

        {/* Editor or Live Preview */}
        {previewMode ? (
          <div className="px-3 py-2.5 min-h-[44px] text-xs sm:text-sm text-[#1E1419] bg-[#FFFDFB]">
            {value.trim() ? (
              <FormattedText text={value} inline={previewInline} />
            ) : (
              <span className="text-[#8D8680] italic">Nothing to preview yet...</span>
            )}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            rows={rows}
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 bg-white text-[#1E1419] text-xs sm:text-sm focus:outline-none resize-y leading-relaxed"
          />
        )}
      </div>

      {helperText && (
        <p className="text-[10px] text-[#5C4952] font-medium">{helperText}</p>
      )}
    </div>
  );
};
