import React from 'react';
import {
  hasBlockSyntax,
  parseInlineTokens,
  parseRichBlocks,
  type InlineToken,
} from '../../utils/richText.ts';

interface FormattedTextProps {
  text?: string | null;
  className?: string;
  /**
   * When true, single-line content renders as an inline React fragment (ideal inside headings/labels)
   * while still cleanly rendering bullet/numbered lists if present.
   */
  inline?: boolean;
  /**
   * Set to true inside clickable <button> cards so links do not produce invalid nested <a> tags.
   */
  disableLinks?: boolean;
}

const renderInlineTokens = (
  tokens: InlineToken[],
  keyPrefix: string,
  disableLinks: boolean
): React.ReactNode => {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'text':
        return <React.Fragment key={key}>{token.text}</React.Fragment>;
      case 'bold':
        return (
          <strong key={key} className="font-bold">
            {renderInlineTokens(token.children, key, disableLinks)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderInlineTokens(token.children, key, disableLinks)}
          </em>
        );
      case 'underline':
        return (
          <u key={key} className="underline underline-offset-2 decoration-current/60">
            {renderInlineTokens(token.children, key, disableLinks)}
          </u>
        );
      case 'strike':
        return (
          <del key={key} className="line-through opacity-75">
            {renderInlineTokens(token.children, key, disableLinks)}
          </del>
        );
      case 'code':
        return (
          <code
            key={key}
            className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-[#FAF5F0] border border-[#EAE1DA]"
          >
            {token.text}
          </code>
        );
      case 'link': {
        if (disableLinks) {
          return (
            <span key={key} className="underline underline-offset-2 text-[#A64B3C]">
              {renderInlineTokens(token.label, key, disableLinks)}
            </span>
          );
        }
        const isExternal = /^https?:\/\//i.test(token.url);
        return (
          <a
            key={key}
            href={token.url}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            onClick={(e) => e.stopPropagation()}
            className="underline underline-offset-2 text-[#A64B3C] hover:text-[#8E3E30] font-semibold"
          >
            {renderInlineTokens(token.label, key, disableLinks)}
          </a>
        );
      }
      default:
        return null;
    }
  });
};

export const FormattedText: React.FC<FormattedTextProps> = ({
  text,
  className = '',
  inline = false,
  disableLinks = false,
}) => {
  const raw = String(text || '');
  if (!raw.trim()) return null;

  // Compact inline path when single-line without block syntax
  if (inline && !hasBlockSyntax(raw)) {
    const tokens = parseInlineTokens(raw);
    if (className) {
      return <span className={className}>{renderInlineTokens(tokens, 'inline', disableLinks)}</span>;
    }
    return <>{renderInlineTokens(tokens, 'inline', disableLinks)}</>;
  }

  const blocks = parseRichBlocks(raw);
  if (blocks.length === 0) return null;

  const Wrapper = inline ? 'span' : 'div';
  const spacingClass = inline ? 'inline-block space-y-1' : 'space-y-2';

  return (
    <Wrapper className={`${spacingClass} ${className}`.trim()}>
      {blocks.map((block, bIdx) => {
        const bKey = `blk-${bIdx}`;
        switch (block.type) {
          case 'heading': {
            const sizeCls =
              block.level === 1
                ? 'text-[1.15em] font-bold'
                : block.level === 2
                  ? 'text-[1.08em] font-bold'
                  : 'text-[1.02em] font-bold';
            return (
              <span key={bKey} className={`block leading-snug ${sizeCls}`}>
                {renderInlineTokens(block.children, bKey, disableLinks)}
              </span>
            );
          }
          case 'ul':
            return (
              <ul
                key={bKey}
                className="list-disc pl-5 space-y-1 marker:text-[#A64B3C]"
              >
                {block.items.map((itemTokens, iIdx) => (
                  <li key={`${bKey}-li-${iIdx}`} className="leading-relaxed">
                    {renderInlineTokens(itemTokens, `${bKey}-li-${iIdx}`, disableLinks)}
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol
                key={bKey}
                className="list-decimal pl-5 space-y-1 marker:text-[#A64B3C] marker:font-semibold"
              >
                {block.items.map((itemTokens, iIdx) => (
                  <li key={`${bKey}-li-${iIdx}`} className="leading-relaxed">
                    {renderInlineTokens(itemTokens, `${bKey}-li-${iIdx}`, disableLinks)}
                  </li>
                ))}
              </ol>
            );
          case 'quote':
            return (
              <blockquote
                key={bKey}
                className="rounded-xl bg-[#FAF5F0] border border-[#EAE1DA] px-3.5 py-2 italic text-[#5C5350]"
              >
                {block.lines.map((lineTokens, lIdx) => (
                  <span key={`${bKey}-ql-${lIdx}`} className="block leading-relaxed">
                    {renderInlineTokens(lineTokens, `${bKey}-ql-${lIdx}`, disableLinks)}
                  </span>
                ))}
              </blockquote>
            );
          case 'paragraph':
            return (
              <span key={bKey} className="block leading-relaxed">
                {block.lines.map((lineTokens, lIdx) => (
                  <React.Fragment key={`${bKey}-pl-${lIdx}`}>
                    {lIdx > 0 && <br />}
                    {renderInlineTokens(lineTokens, `${bKey}-pl-${lIdx}`, disableLinks)}
                  </React.Fragment>
                ))}
              </span>
            );
          default:
            return null;
        }
      })}
    </Wrapper>
  );
};
