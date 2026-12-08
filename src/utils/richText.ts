export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'underline'; children: InlineToken[] }
  | { type: 'strike'; children: InlineToken[] }
  | { type: 'code'; text: string }
  | { type: 'link'; label: InlineToken[]; url: string };

export type RichBlock =
  | { type: 'heading'; level: 1 | 2 | 3; children: InlineToken[] }
  | { type: 'ul'; items: InlineToken[][] }
  | { type: 'ol'; items: InlineToken[][] }
  | { type: 'quote'; lines: InlineToken[][] }
  | { type: 'paragraph'; lines: InlineToken[][] };

const SAFE_URL_RE = /^(https?:\/\/[^\s<>"']+|\/[^\s<>"']*)$/i;

export function sanitizeRichLinkUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  if (SAFE_URL_RE.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Parses inline tokens safely into a pure AST (never HTML strings):
 * Supports **bold**, __underline__, ~~strike~~, *italic*, `code`, and [label](url).
 */
export function parseInlineTokens(input: string, depth = 0): InlineToken[] {
  if (!input) return [];
  if (depth > 6) return [{ type: 'text', text: input }];

  const tokens: InlineToken[] = [];
  let i = 0;

  const pushText = (str: string) => {
    if (!str) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === 'text') {
      prev.text += str;
    } else {
      tokens.push({ type: 'text', text: str });
    }
  };

  while (i < input.length) {
    // 1. Escaped character \* \_ \~ \[
    if (input[i] === '\\' && i + 1 < input.length) {
      pushText(input[i + 1]);
      i += 2;
      continue;
    }

    // 2. Link: [label](url)
    if (input[i] === '[') {
      const closeBracket = input.indexOf(']', i + 1);
      if (closeBracket > i + 1 && input[closeBracket + 1] === '(') {
        const closeParen = input.indexOf(')', closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const rawLabel = input.slice(i + 1, closeBracket);
          const rawUrl = input.slice(closeBracket + 2, closeParen);
          const safeUrl = sanitizeRichLinkUrl(rawUrl);
          if (safeUrl) {
            tokens.push({
              type: 'link',
              label: parseInlineTokens(rawLabel, depth + 1),
              url: safeUrl,
            });
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    // 3. Bold: **text**
    if (input.startsWith('**', i)) {
      const end = input.indexOf('**', i + 2);
      if (end > i + 2) {
        tokens.push({
          type: 'bold',
          children: parseInlineTokens(input.slice(i + 2, end), depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    // 4. Underline: __text__
    if (input.startsWith('__', i)) {
      const end = input.indexOf('__', i + 2);
      if (end > i + 2) {
        tokens.push({
          type: 'underline',
          children: parseInlineTokens(input.slice(i + 2, end), depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    // 5. Strikethrough: ~~text~~
    if (input.startsWith('~~', i)) {
      const end = input.indexOf('~~', i + 2);
      if (end > i + 2) {
        tokens.push({
          type: 'strike',
          children: parseInlineTokens(input.slice(i + 2, end), depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    // 6. Inline code: `text`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end > i + 1) {
        tokens.push({
          type: 'code',
          text: input.slice(i + 1, end),
        });
        i = end + 1;
        continue;
      }
    }

    // 7. Italic: *text* (only single asterisk, not **)
    if (input[i] === '*' && input[i + 1] !== '*') {
      let searchFrom = i + 1;
      let end = -1;
      while (searchFrom < input.length) {
        const candidate = input.indexOf('*', searchFrom);
        if (candidate === -1) break;
        if (input[candidate + 1] !== '*' && input[candidate - 1] !== '\\') {
          end = candidate;
          break;
        }
        searchFrom = candidate + 2;
      }
      if (end > i + 1) {
        tokens.push({
          type: 'italic',
          children: parseInlineTokens(input.slice(i + 1, end), depth + 1),
        });
        i = end + 1;
        continue;
      }
    }

    pushText(input[i]);
    i += 1;
  }

  return tokens;
}

const HEADING_RE = /^(#{1,3})\s+(.+)$/;
const BULLET_RE = /^\s*(?:[-•*]|\u2022)\s+(.+)$/;
const NUMBERED_RE = /^\s*\d+[.)]\s+(.+)$/;
const QUOTE_RE = /^\s*>\s?(.*)$/;

export function parseRichBlocks(input?: string | null): RichBlock[] {
  const normalized = String(input || '').replace(/\r\n/g, '\n');
  if (!normalized.trim()) return [];

  const lines = normalized.split('\n');
  const blocks: RichBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line separator
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const hMatch = line.match(HEADING_RE);
    if (hMatch) {
      const level = Math.min(3, hMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        children: parseInlineTokens(hMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    // Bullet list (- item / • item / * item)
    if (BULLET_RE.test(line)) {
      const items: InlineToken[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(BULLET_RE);
        if (!m) break;
        items.push(parseInlineTokens(m[1]));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Numbered list (1. item)
    if (NUMBERED_RE.test(line)) {
      const items: InlineToken[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(NUMBERED_RE);
        if (!m) break;
        items.push(parseInlineTokens(m[1]));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Blockquote (> line)
    if (QUOTE_RE.test(line)) {
      const qLines: InlineToken[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(QUOTE_RE);
        if (!m) break;
        if (m[1].trim() || qLines.length > 0) {
          qLines.push(parseInlineTokens(m[1]));
        }
        i += 1;
      }
      if (qLines.length > 0) {
        blocks.push({ type: 'quote', lines: qLines });
      }
      continue;
    }

    // Standard paragraph (collect consecutive non-block lines)
    const pLines: InlineToken[][] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !HEADING_RE.test(lines[i]) &&
      !BULLET_RE.test(lines[i]) &&
      !NUMBERED_RE.test(lines[i]) &&
      !QUOTE_RE.test(lines[i])
    ) {
      pLines.push(parseInlineTokens(lines[i]));
      i += 1;
    }
    if (pLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: pLines });
    }
  }

  return blocks;
}

export function hasBlockSyntax(input?: string | null): boolean {
  const normalized = String(input || '').replace(/\r\n/g, '\n');
  if (!normalized.includes('\n')) {
    return (
      HEADING_RE.test(normalized) ||
      BULLET_RE.test(normalized) ||
      NUMBERED_RE.test(normalized) ||
      QUOTE_RE.test(normalized)
    );
  }
  return true;
}

/**
 * Strips rich formatting markers cleanly into readable plain text for alt attributes,
 * <title>, JSON-LD structured data, delete confirmations, toasts, and email subjects.
 */
export function stripRichFormatting(
  input?: string | null,
  options: { preserveNewlines?: boolean } = {}
): string {
  const raw = String(input || '');
  if (!raw) return '';

  const lines = raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      let s = line
        .replace(/^\s*#{1,3}\s+/, '')
        .replace(/^\s*(?:[-•*]|\u2022)\s+/, options.preserveNewlines ? '• ' : '')
        .replace(/^\s*\d+[.)]\s+/, (m) => (options.preserveNewlines ? m.trimStart() : ''))
        .replace(/^\s*>\s?/, '');

      // Unwrap markdown links [label](url) -> label
      s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
      // Unwrap inline markers iteratively
      for (let pass = 0; pass < 3; pass++) {
        s = s
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .replace(/__([^_]+)__/g, '$1')
          .replace(/~~([^~]+)~~/g, '$1')
          .replace(/`([^`]+)`/g, '$1')
          .replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, '$1$2');
      }
      return s.replace(/\\([*_~[\]])/g, '$1').trim();
    })
    .filter(Boolean);

  return options.preserveNewlines ? lines.join('\n') : lines.join(' ').replace(/\s+/g, ' ').trim();
}
