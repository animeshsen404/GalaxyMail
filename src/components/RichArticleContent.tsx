import { Fragment, useState } from 'react';
import { Check, Copy, Maximize2 } from 'lucide-react';
import {
  isRichHtmlContent,
  isSafeHttpUrl,
  isValidImageReference,
} from '../utils/galaxyMailLogic';

interface RichArticleContentProps {
  content: string;
  onImageClick?: (url: string, alt: string) => void;
}

type ArticleBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'p'; text: string };

function parseArticleMarkdown(content: string): ArticleBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ArticleBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') });
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !lines[i].trim().startsWith('> ')
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'p', text: paragraphLines.join(' ') });
    }
  }

  return blocks;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="font-mono rounded border border-[#E7E1D3] bg-[#F4F0E5] px-1.5 py-0.5 text-[0.86em] text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#D6BA59]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function isSafeCssColor(raw: string): boolean {
  const v = raw.trim();
  return (
    /^#[0-9a-fA-F]{3,8}$/.test(v) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(
      v
    ) ||
    v === 'transparent'
  );
}

function getAlignClass(el: Element): string {
  const align =
    el.getAttribute('align')?.toLowerCase() ||
    el.getAttribute('style')?.match(/text-align\s*:\s*(left|center|right|justify)/i)?.[1]?.toLowerCase() ||
    '';
  switch (align) {
    case 'center':
      return 'text-center';
    case 'right':
      return 'text-right';
    case 'justify':
      return 'text-justify';
    case 'left':
      return 'text-left';
    default:
      return '';
  }
}

function getSafeColorStyle(el: Element): React.CSSProperties | undefined {
  const styleAttr = el.getAttribute('style') || '';
  const colorAttr = el.getAttribute('color') || '';
  const nextStyle: React.CSSProperties = {};
  let hasAny = false;

  const colorMatch = styleAttr.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  const rawColor = colorMatch?.[1]?.trim() || colorAttr.trim();
  if (rawColor && isSafeCssColor(rawColor)) {
    nextStyle.color = rawColor;
    hasAny = true;
  }

  const bgMatch = styleAttr.match(/background-color\s*:\s*([^;]+)/i);
  const rawBg = bgMatch?.[1]?.trim();
  if (rawBg && isSafeCssColor(rawBg) && rawBg !== 'transparent') {
    nextStyle.backgroundColor = rawBg;
    nextStyle.paddingLeft = '0.2rem';
    nextStyle.paddingRight = '0.2rem';
    nextStyle.borderRadius = '2px';
    hasAny = true;
  }

  return hasAny ? nextStyle : undefined;
}

function renderDomNodeToReact(
  node: Node,
  key: string,
  onImageClick?: (url: string, alt: string) => void
): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  // Drop active/unsafe tags completely
  if (
    ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'].includes(
      tag
    )
  ) {
    return null;
  }

  const children = Array.from(el.childNodes).map((child, idx) => (
    <Fragment key={`${key}-${idx}`}>
      {renderDomNodeToReact(child, `${key}-${idx}`, onImageClick)}
    </Fragment>
  ));

  const alignClass = getAlignClass(el);
  const safeStyle = getSafeColorStyle(el);

  switch (tag) {
    case 'h1':
    case 'h2':
      return (
        <h2
          className={`font-display pt-4 text-2xl font-semibold tracking-tight text-[#111528] dark:text-[#F5F2EA] ${alignClass}`}
          style={safeStyle}
        >
          {children}
        </h2>
      );
    case 'h3':
    case 'h4':
      return (
        <h3
          className={`font-display pt-2 text-xl font-semibold text-[#111528] dark:text-[#F5F2EA] ${alignClass}`}
          style={safeStyle}
        >
          {children}
        </h3>
      );
    case 'div':
      return (
        <div className={`space-y-3 leading-[1.75] ${alignClass}`} style={safeStyle}>
          {children}
        </div>
      );
    case 'p': {
      const hasBlockDescendant = Boolean(
        el.querySelector(
          'p, div, table, figure, ul, ol, pre, blockquote, hr, h1, h2, h3, h4'
        )
      );
      if (hasBlockDescendant) {
        return (
          <div className={`space-y-3 leading-[1.75] ${alignClass}`} style={safeStyle}>
            {children}
          </div>
        );
      }
      return (
        <p className={`leading-[1.75] ${alignClass}`} style={safeStyle}>
          {children}
        </p>
      );
    }
    case 'br':
      return <br />;
    case 'hr':
      return <hr className="my-6 border-[#DED7C6] dark:border-[#242C47]" />;
    case 'strong':
    case 'b':
      return (
        <strong className="font-semibold text-[#111528] dark:text-white" style={safeStyle}>
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em className="italic" style={safeStyle}>
          {children}
        </em>
      );
    case 'u':
      return (
        <u className="underline underline-offset-4" style={safeStyle}>
          {children}
        </u>
      );
    case 's':
    case 'strike':
    case 'del':
      return (
        <s className="line-through opacity-80" style={safeStyle}>
          {children}
        </s>
      );
    case 'mark':
      return (
        <mark
          className="rounded-xs bg-[#FEF08A] px-1 text-[#111528]"
          style={safeStyle}
        >
          {children}
        </mark>
      );
    case 'span':
    case 'font':
      return (
        <span className={alignClass} style={safeStyle}>
          {children}
        </span>
      );
    case 'sup':
      return <sup>{children}</sup>;
    case 'sub':
      return <sub>{children}</sub>;
    case 'code':
      return (
        <code className="font-mono rounded border border-[#E7E1D3] bg-[#F4F0E5] px-1.5 py-0.5 text-[0.86em] text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#D6BA59]">
          {children}
        </code>
      );
    case 'pre':
      return (
        <pre className="font-mono overflow-x-auto rounded-lg border border-[#242C47] bg-[#0D111F] p-4 text-xs leading-relaxed text-[#F5F2EA]">
          {children}
        </pre>
      );
    case 'blockquote':
      return (
        <blockquote
          className={`rounded-lg border border-[#E7E1D3] border-l-4 border-l-[#9A7B22] bg-[#F4F0E5] px-6 py-4 text-sm leading-relaxed font-medium text-[#111528] italic dark:border-[#242C47] dark:border-l-[#D6BA59] dark:bg-[#12182D] dark:text-[#E8E4D8] ${alignClass}`}
        >
          {children}
        </blockquote>
      );
    case 'ul':
      return <ul className="list-disc space-y-2 pl-6">{children}</ul>;
    case 'ol':
      return <ol className="list-decimal space-y-2 pl-6">{children}</ol>;
    case 'li':
      return (
        <li className={`leading-[1.7] ${alignClass}`} style={safeStyle}>
          {children}
        </li>
      );
    case 'a': {
      const rawHref = el.getAttribute('href') || '';
      if (!isSafeHttpUrl(rawHref)) {
        return <span>{children}</span>;
      }
      const isExternal =
        rawHref.startsWith('https://') || rawHref.startsWith('http://');
      return (
        <a
          href={rawHref}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="font-medium text-[#85691B] underline decoration-[#9A7B22]/70 underline-offset-4 hover:text-[#111528] dark:text-[#D6BA59] dark:hover:text-white"
        >
          {children}
        </a>
      );
    }
    case 'figure':
      return (
        <figure className="my-6 overflow-hidden rounded-xl border border-[#DED7C6] bg-white p-3 dark:border-[#242C47] dark:bg-[#12182D]">
          {children}
        </figure>
      );
    case 'figcaption':
      return (
        <figcaption className="mt-2.5 text-center text-xs font-medium text-[#5D6478] dark:text-[#98A2BE]">
          {children}
        </figcaption>
      );
    case 'img': {
      const src = el.getAttribute('src') || '';
      if (!isValidImageReference(src)) {
        return null;
      }
      const alt = el.getAttribute('alt') || 'Article figure';
      return (
        <span className="group relative block overflow-hidden rounded-lg bg-[#F4F0E5] dark:bg-[#090C16]">
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onClick={() => onImageClick?.(src, alt)}
            className={`mx-auto max-h-[460px] w-full rounded-lg object-contain ${
              onImageClick ? 'cursor-zoom-in' : ''
            }`}
          />
          {onImageClick && (
            <button
              type="button"
              onClick={() => onImageClick(src, alt)}
              aria-label={`Expand ${alt}`}
              className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md border border-[#242C47] bg-[#0D111F]/85 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Maximize2 className="h-3 w-3 text-[#D6BA59]" aria-hidden="true" />
              <span>Zoom</span>
            </button>
          )}
        </span>
      );
    }
    case 'table':
      return (
        <div className="my-6 overflow-x-auto rounded-lg border border-[#DED7C6] dark:border-[#242C47]">
          <table className="w-full border-collapse text-left text-sm">{children}</table>
        </div>
      );
    case 'thead':
      return (
        <thead className="bg-[#F4F0E5] text-xs font-semibold text-[#111528] dark:bg-[#12182D] dark:text-[#F5F2EA]">
          {children}
        </thead>
      );
    case 'tbody':
      return (
        <tbody className="divide-y divide-[#E7E1D3] bg-white dark:divide-[#242C47] dark:bg-[#0D111F]">
          {children}
        </tbody>
      );
    case 'tfoot':
      return <tfoot className="bg-[#F4F0E5] dark:bg-[#12182D]">{children}</tfoot>;
    case 'tr':
      return (
        <tr className="border-b border-[#E7E1D3] last:border-b-0 dark:border-[#242C47]">
          {children}
        </tr>
      );
    case 'th':
      return (
        <th className="border-r border-[#E7E1D3] px-4 py-2.5 font-semibold last:border-r-0 dark:border-[#242C47]">
          {children}
        </th>
      );
    case 'td':
      return (
        <td className="border-r border-[#E7E1D3] px-4 py-2.5 text-[#282D40] last:border-r-0 dark:border-[#242C47] dark:text-[#DDE2EE]">
          {children}
        </td>
      );
    default:
      return <span className={alignClass}>{children}</span>;
  }
}

export function RichArticleContent({ content, onImageClick }: RichArticleContentProps) {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  const handleCopyCode = (code: string, idx: number) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code).catch(() => undefined);
    }
    setCopiedCodeIdx(idx);
    setTimeout(() => {
      setCopiedCodeIdx((curr) => (curr === idx ? null : curr));
    }, 1800);
  };

  if (isRichHtmlContent(content) && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(content, 'text/html');
    const nodes = Array.from(doc.body.childNodes);

    return (
      <div className="mx-auto max-w-[68ch] space-y-5 text-base leading-[1.75] text-[#282D40] dark:text-[#DDE2EE]">
        {nodes.map((node, idx) => (
          <Fragment key={`html-node-${idx}`}>
            {renderDomNodeToReact(node, `node-${idx}`, onImageClick)}
          </Fragment>
        ))}
      </div>
    );
  }

  const blocks = parseArticleMarkdown(content);
  return (
    <div className="mx-auto max-w-[68ch] space-y-6 text-base leading-[1.75] text-[#282D40] dark:text-[#DDE2EE]">
      {blocks.map((block, idx) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={idx}
              className="font-display pt-4 text-2xl font-semibold tracking-tight text-[#111528] dark:text-[#F5F2EA]"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3
              key={idx}
              className="font-display pt-2 text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]"
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-2.5 pl-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-3">
                  <Check
                    aria-hidden="true"
                    className="mt-1.5 h-4 w-4 shrink-0 text-[#85691B] dark:text-[#D6BA59]"
                  />
                  <span>{renderInlineMarkdown(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="rounded-lg border border-[#E7E1D3] border-l-4 border-l-[#9A7B22] bg-[#F4F0E5] px-6 py-4 text-sm leading-relaxed font-medium text-[#111528] italic dark:border-[#242C47] dark:border-l-[#D6BA59] dark:bg-[#12182D] dark:text-[#E8E4D8]"
            >
              {renderInlineMarkdown(block.text)}
            </blockquote>
          );
        }
        if (block.type === 'code') {
          const isCopied = copiedCodeIdx === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-lg border border-[#242C47] bg-[#0D111F] text-[#E8E4D8]"
            >
              <div className="flex items-center justify-between border-b border-[#242C47] px-4 py-2 text-xs text-[#98A2BE]">
                <span className="font-mono uppercase">{block.lang}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(block.code, idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6BA59] hover:text-white"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="font-mono overflow-x-auto p-4 text-xs leading-relaxed text-[#F5F2EA]">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(block.text)}</p>;
      })}
    </div>
  );
}
