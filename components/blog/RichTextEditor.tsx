'use client';

import { useRef } from 'react';

type Props = {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  rows?: number;
  placeholder?: string;
};

export default function RichTextEditor({
  value, onChange, language = 'English', rows = 16, placeholder = 'Start writing your article...',
}: Props) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const rtl = language === 'Urdu';
  const wordCount = value.trim() ? value.trim().split(/\\s+/).length : 0;

  function wrapSelection(before: string, after = before) {
    const input = inputRef.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = value.slice(start, end) || 'your text';
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function insertBlock(prefix: string) {
    const input = inputRef.current;
    if (!input) return;
    const start = input.selectionStart;
    const lineStart = value.lastIndexOf('\\n', Math.max(0, start - 1)) + 1;
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    onChange(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  function addLink() {
    const url = window.prompt('Enter the full link URL (https://...)');
    if (!url || !/^https?:\\/\\//i.test(url)) return;
    const input = inputRef.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const label = value.slice(start, end) || 'link text';
    const token = '[' + label + '](' + url + ')';
    onChange(value.slice(0, start) + token + value.slice(end));
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + 1, start + 1 + label.length);
    });
  }

  const controls = [
    { label: 'B', title: 'Bold', action: () => wrapSelection('**'), style: 'bold' },
    { label: 'I', title: 'Italic', action: () => wrapSelection('*'), style: 'italic' },
    { label: 'U', title: 'Underline', action: () => wrapSelection('__'), style: 'underline' },
    { label: 'H2', title: 'Section heading', action: () => insertBlock('## '), style: '' },
    { label: 'H3', title: 'Subheading', action: () => insertBlock('### '), style: '' },
    { label: '❝', title: 'Block quote', action: () => insertBlock('> '), style: '' },
    { label: '• List', title: 'Bullet list item', action: () => insertBlock('- '), style: '' },
    { label: '1. List', title: 'Numbered list item', action: () => insertBlock('1. '), style: '' },
    { label: 'Link', title: 'Insert link', action: addLink, style: '' },
    { label: '18px', title: 'Large text', action: () => wrapSelection('[size=18]', '[/size]'), style: '' },
    { label: '14px', title: 'Small text', action: () => wrapSelection('[size=14]', '[/size]'), style: '' },
  ];

  return (
    <div className="richEditor">
      <div className="richEditorToolbar" role="toolbar" aria-label="Article formatting tools">
        {controls.map((control) => (
          <button key={control.title} type="button" title={control.title} onClick={control.action} className={control.style}>
            {control.label}
          </button>
        ))}
        <button type="button" title="Clear all formatting" onClick={() => onChange(value.replace(/\\*\\*|\\*|__|\\[size=\\d+\\]|\\[\\/size\\]/g, ''))}>
          Clear
        </button>
      </div>
      <textarea
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        dir={rtl ? 'rtl' : 'auto'}
        spellCheck
        required
      />
      <div className="richEditorFooter">
        <span>{wordCount.toLocaleString()} words · {value.length.toLocaleString()} characters</span>
        <span>Formatting is applied in the published article preview</span>
      </div>
      <style jsx>{`
        .richEditor { border: 1px solid #d7e2e7; border-radius: 10px; overflow: hidden; background: #fff; }
        .richEditorToolbar { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; background: #f6f9fa; border-bottom: 1px solid #e2eaed; }
        .richEditorToolbar button { min-height: 34px; padding: 6px 10px; border: 1px solid #d8e2e7; border-radius: 6px; background: #fff; color: #294357; font-size: 12px; cursor: pointer; }
        .richEditorToolbar button:hover { border-color: #18a5a0; color: #087f7b; background: #f0fbfa; }
        .richEditorToolbar .bold { font-weight: 800; }
        .richEditorToolbar .italic { font-style: italic; }
        .richEditorToolbar .underline { text-decoration: underline; }
        .richEditor textarea { display: block; width: 100%; min-height: 340px; padding: 20px; border: 0; border-radius: 0; outline: none; resize: vertical; color: #20384b; background: #fff; font: 16px/1.9 'DM Sans', 'Noto Sans Devanagari', sans-serif; }
        .richEditorFooter { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 9px 13px; border-top: 1px solid #edf1f3; color: #718392; font-size: 11px; }
        @media(max-width:600px) { .richEditorToolbar { gap: 5px; } .richEditorToolbar button { padding: 6px 8px; } .richEditor textarea { min-height: 280px; padding: 14px; } }
      `}</style>
    </div>
  );
}
