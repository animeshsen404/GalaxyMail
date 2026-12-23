import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Eraser,
  FileCode,
  Highlighter,
  ImagePlus,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Outdent,
  Palette,
  Redo2,
  Strikethrough,
  Table2,
  Type,
  Underline,
  Undo2,
} from 'lucide-react';
import { optimizeImageFileForFirestore } from '../services/adminStore';
import {
  convertMarkdownToEditorHtml,
  countArticleWordsAndChars,
  estimateReadTimeMinutes,
  isSafeHttpUrl,
  isValidImageReference,
} from '../utils/galaxyMailLogic';

interface RichWordEditorProps {
  value: string;
  editorInstanceKey: string;
  onChange: (html: string) => void;
  onSyncReadTime?: (minutes: number) => void;
  onAlsoAddGalleryImages?: (items: { url: string; caption: string }[]) => void;
  onRegisterInsertImage?: (fn: (url: string, caption?: string) => void) => void;
  onStatusNotice?: (notice: { ok: boolean; message: string } | null) => void;
}

const TEXT_COLOR_SWATCHES = [
  { label: 'Default Ink', value: '#111528' },
  { label: 'Slate Gray', value: '#4D5366' },
  { label: 'Brass Gold', value: '#85691B' },
  { label: 'Emerald', value: '#0F766E' },
  { label: 'Royal Blue', value: '#1D4ED8' },
  { label: 'Crimson', value: '#B91C1C' },
] as const;

const HIGHLIGHT_SWATCHES = [
  { label: 'None', value: 'transparent' },
  { label: 'Warm Yellow', value: '#FEF08A' },
  { label: 'Soft Mint', value: '#DCFCE7' },
  { label: 'Sky Tint', value: '#DBEAFE' },
  { label: 'Rose Tint', value: '#FCE7F3' },
] as const;

function sanitizeEditorHtml(rawHtml: string): string {
  if (typeof DOMParser === 'undefined') return rawHtml;
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const forbidden = doc.body.querySelectorAll(
    'script, style, iframe, object, embed, form, input, button, textarea, select, meta, link'
  );
  forbidden.forEach((el) => el.remove());

  const walk = (root: Element) => {
    for (const child of Array.from(root.children)) {
      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'srcdoc') {
          child.removeAttribute(attr.name);
        } else if (name === 'href' && !isSafeHttpUrl(attr.value)) {
          child.removeAttribute(attr.name);
        } else if (name === 'src' && !isValidImageReference(attr.value)) {
          child.removeAttribute(attr.name);
        }
      }
      walk(child);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

function escapeHtmlAttrValue(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlTextValue(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function RichWordEditor({
  value,
  editorInstanceKey,
  onChange,
  onSyncReadTime,
  onAlsoAddGalleryImages,
  onRegisterInsertImage,
  onStatusNotice,
}: RichWordEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastHtmlRef = useRef<string>('');
  const savedRangeRef = useRef<Range | null>(null);
  const multiImageInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceMode, setSourceMode] = useState(false);
  const [blockType, setBlockType] = useState('p');
  const [isUploadingImages, setIsUploadingImages] = useState(false);

  // Popover tool states
  const [activePopover, setActivePopover] = useState<
    null | 'textColor' | 'highlight' | 'link' | 'imageUrl' | 'table'
  >(null);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [linkTextInput, setLinkTextInput] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageCaptionInput, setImageCaptionInput] = useState('');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Hydrate contentEditable whenever editorInstanceKey changes or external value resets
  useEffect(() => {
    const html = sanitizeEditorHtml(convertMarkdownToEditorHtml(value));
    lastHtmlRef.current = html;
    if (editorRef.current && editorRef.current.innerHTML !== html) {
      editorRef.current.innerHTML = html;
    }
  }, [editorInstanceKey]);

  // Also sync if value becomes completely empty externally (e.g. resetForm)
  useEffect(() => {
    if (!value.trim() && lastHtmlRef.current !== '<p></p>') {
      lastHtmlRef.current = '<p></p>';
      if (editorRef.current) {
        editorRef.current.innerHTML = '<p></p>';
      }
    }
  }, [value]);

  const captureSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const emitCurrentHtml = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastHtmlRef.current = html;
    onChange(html);
  };

  const execFormatCommand = (command: string, commandValue?: string) => {
    if (sourceMode) return;
    restoreSelection();
    document.execCommand(command, false, commandValue);
    emitCurrentHtml();
    captureSelection();
  };

  const handleBlockChange = (nextBlock: string) => {
    setBlockType(nextBlock);
    if (sourceMode) return;
    restoreSelection();
    document.execCommand('formatBlock', false, nextBlock);
    emitCurrentHtml();
    captureSelection();
  };

  const insertHtmlAtCursor = (htmlSnippet: string) => {
    if (sourceMode) {
      const next = `${value}\n${htmlSnippet}`;
      onChange(next);
      return;
    }
    restoreSelection();
    const ok = document.execCommand('insertHTML', false, htmlSnippet);
    if (!ok && editorRef.current) {
      editorRef.current.insertAdjacentHTML('beforeend', htmlSnippet);
    }
    emitCurrentHtml();
    captureSelection();
  };

  const insertImageFigure = (url: string, caption = '') => {
    const cleanUrl = url.trim();
    if (!isValidImageReference(cleanUrl)) return;
    const safeSrc = escapeHtmlAttrValue(cleanUrl);
    const safeAlt = escapeHtmlAttrValue(caption.trim() || 'Article illustration');
    const captionHtml = caption.trim()
      ? `<figcaption>${escapeHtmlTextValue(caption.trim())}</figcaption>`
      : '';
    insertHtmlAtCursor(
      `<figure><img src="${safeSrc}" alt="${safeAlt}" />${captionHtml}</figure><p><br/></p>`
    );
  };

  useEffect(() => {
    onRegisterInsertImage?.(insertImageFigure);
  });

  const handleMultiImageFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    onStatusNotice?.(null);
    setIsUploadingImages(true);
    const addedItems: { url: string; caption: string }[] = [];

    try {
      for (const file of files) {
        const optimized = await optimizeImageFileForFirestore(file, {
          maxWidth: 1100,
          targetMaxBytes: 135000,
        });
        const cleanCaption = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim()
          .slice(0, 120);
        addedItems.push({ url: optimized, caption: cleanCaption });
      }

      if (addedItems.length > 0) {
        const htmlBundle = addedItems
          .map((item) => {
            const safeSrc = escapeHtmlAttrValue(item.url);
            const safeAlt = escapeHtmlAttrValue(item.caption || 'Article image');
            const figcap = item.caption
              ? `<figcaption>${escapeHtmlTextValue(item.caption)}</figcaption>`
              : '';
            return `<figure><img src="${safeSrc}" alt="${safeAlt}" />${figcap}</figure>`;
          })
          .join('');
        insertHtmlAtCursor(`${htmlBundle}<p><br/></p>`);
        onAlsoAddGalleryImages?.(addedItems);
        onStatusNotice?.({
          ok: true,
          message: `Inserted ${addedItems.length} image${
            addedItems.length > 1 ? 's' : ''
          } into your article document and attached gallery.`,
        });
      }
    } catch (error) {
      onStatusNotice?.({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Could not process one or more selected images.',
      });
    } finally {
      setIsUploadingImages(false);
    }
  };

  const handleInsertLinkSubmit = () => {
    const cleanUrl = linkUrlInput.trim();
    if (!isSafeHttpUrl(cleanUrl)) {
      onStatusNotice?.({
        ok: false,
        message: 'Link URL must start with https://, http://, or /.',
      });
      return;
    }
    const label = linkTextInput.trim();
    if (label) {
      insertHtmlAtCursor(
        `<a href="${escapeHtmlAttrValue(cleanUrl)}">${escapeHtmlTextValue(label)}</a>`
      );
    } else {
      execFormatCommand('createLink', cleanUrl);
    }
    setActivePopover(null);
    setLinkUrlInput('https://');
    setLinkTextInput('');
  };

  const handleInsertImageUrlSubmit = () => {
    const cleanUrl = imageUrlInput.trim();
    if (!isValidImageReference(cleanUrl)) {
      onStatusNotice?.({
        ok: false,
        message: 'Image URL must be an https://, http://, or /assets path.',
      });
      return;
    }
    insertImageFigure(cleanUrl, imageCaptionInput.trim());
    onAlsoAddGalleryImages?.([
      { url: cleanUrl, caption: imageCaptionInput.trim() },
    ]);
    setActivePopover(null);
    setImageUrlInput('');
    setImageCaptionInput('');
  };

  const handleInsertTableSubmit = () => {
    const rows = Math.max(2, Math.min(8, tableRows));
    const cols = Math.max(2, Math.min(6, tableCols));
    const headerCells = Array.from({ length: cols }, (_, c) => `<th>Column ${c + 1}</th>`).join(
      ''
    );
    const bodyRows = Array.from({ length: rows - 1 }, () => {
      const cells = Array.from({ length: cols }, () => '<td>Cell</td>').join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    insertHtmlAtCursor(
      `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table><p><br/></p>`
    );
    setActivePopover(null);
  };

  const handleInlineCodeWrap = () => {
    if (sourceMode) return;
    restoreSelection();
    const sel = window.getSelection();
    const selectedText = sel?.toString().trim() || 'code';
    insertHtmlAtCursor(`<code>${escapeHtmlTextValue(selectedText)}</code>`);
  };

  const handleToggleSourceMode = () => {
    if (!sourceMode && editorRef.current) {
      emitCurrentHtml();
    } else if (sourceMode) {
      const sanitized = sanitizeEditorHtml(convertMarkdownToEditorHtml(value));
      lastHtmlRef.current = sanitized;
      onChange(sanitized);
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = sanitized;
        }
      });
    }
    setActivePopover(null);
    setSourceMode((prev) => !prev);
  };

  const { words, characters } = countArticleWordsAndChars(value);
  const autoReadMinutes = estimateReadTimeMinutes(value);

  const toolbarBtnClass =
    'inline-flex h-8 w-8 items-center justify-center rounded-sm border border-transparent text-[#181C2E] transition-colors hover:border-[#DED6C1] hover:bg-white disabled:opacity-40 dark:text-[#EAE6D7] dark:hover:border-[#2F3550] dark:hover:bg-[#23283F]';

  return (
    <div className="overflow-hidden rounded-md border border-[#DED6C1] bg-[#FAF6EA] dark:border-[#2F3550] dark:bg-[#161928]">
      {/* MS Word-Style Ribbon Toolbar */}
      <div className="border-b border-[#DED6C1] bg-[#F3EDE0] p-2 dark:border-[#2F3550] dark:bg-[#1D2134]">
        <div className="flex flex-wrap items-center gap-1">
          {/* History */}
          <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#DED6C1] dark:border-[#2F3550]">
            <button
              type="button"
              title="Undo"
              aria-label="Undo"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('undo')}
              className={toolbarBtnClass}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Redo"
              aria-label="Redo"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('redo')}
              className={toolbarBtnClass}
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Paragraph / Heading Style */}
          <div className="flex items-center gap-1 px-1.5 border-r border-[#DED6C1] dark:border-[#2F3550]">
            <Type className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]" aria-hidden="true" />
            <select
              aria-label="Paragraph style"
              disabled={sourceMode}
              value={blockType}
              onChange={(e) => handleBlockChange(e.target.value)}
              className="h-8 rounded-sm border border-[#DED6C1] bg-white px-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none disabled:opacity-50 dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            >
              <option value="p">Normal Text</option>
              <option value="h1">Heading 1</option>
              <option value="h2">Heading 2</option>
              <option value="h3">Heading 3</option>
              <option value="blockquote">Block Quote</option>
              <option value="pre">Code Block</option>
            </select>
          </div>

          {/* Character Formatting */}
          <div className="flex items-center gap-0.5 px-1.5 border-r border-[#DED6C1] dark:border-[#2F3550]">
            <button
              type="button"
              title="Bold (Ctrl+B)"
              aria-label="Bold"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('bold')}
              className={toolbarBtnClass}
            >
              <Bold className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Italic (Ctrl+I)"
              aria-label="Italic"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('italic')}
              className={toolbarBtnClass}
            >
              <Italic className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Underline (Ctrl+U)"
              aria-label="Underline"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('underline')}
              className={toolbarBtnClass}
            >
              <Underline className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Strikethrough"
              aria-label="Strikethrough"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('strikeThrough')}
              className={toolbarBtnClass}
            >
              <Strikethrough className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Inline Code"
              aria-label="Inline Code"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleInlineCodeWrap}
              className={toolbarBtnClass}
            >
              <Code className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {/* Text Color Popover Trigger */}
            <button
              type="button"
              title="Font Color"
              aria-label="Font Color"
              disabled={sourceMode}
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() =>
                setActivePopover((curr) =>
                  curr === 'textColor' ? null : 'textColor'
                )
              }
              className={toolbarBtnClass}
            >
              <Palette className="h-3.5 w-3.5 text-[#85691B] dark:text-[#D6BA59]" aria-hidden="true" />
            </button>

            {/* Highlight Color Popover Trigger */}
            <button
              type="button"
              title="Highlight Color"
              aria-label="Highlight Color"
              disabled={sourceMode}
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() =>
                setActivePopover((curr) =>
                  curr === 'highlight' ? null : 'highlight'
                )
              }
              className={toolbarBtnClass}
            >
              <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Alignment & Lists */}
          <div className="flex items-center gap-0.5 px-1.5 border-r border-[#DED6C1] dark:border-[#2F3550]">
            <button
              type="button"
              title="Align Left"
              aria-label="Align Left"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('justifyLeft')}
              className={toolbarBtnClass}
            >
              <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Align Center"
              aria-label="Align Center"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('justifyCenter')}
              className={toolbarBtnClass}
            >
              <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Align Right"
              aria-label="Align Right"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('justifyRight')}
              className={toolbarBtnClass}
            >
              <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Justify"
              aria-label="Justify"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('justifyFull')}
              className={toolbarBtnClass}
            >
              <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Bulleted List"
              aria-label="Bulleted List"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('insertUnorderedList')}
              className={toolbarBtnClass}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Numbered List"
              aria-label="Numbered List"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('insertOrderedList')}
              className={toolbarBtnClass}
            >
              <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Decrease Indent"
              aria-label="Decrease Indent"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('outdent')}
              className={toolbarBtnClass}
            >
              <Outdent className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Increase Indent"
              aria-label="Increase Indent"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('indent')}
              className={toolbarBtnClass}
            >
              <Indent className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Insert Tools */}
          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              title="Insert Hyperlink"
              aria-label="Insert Hyperlink"
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() =>
                setActivePopover((curr) => (curr === 'link' ? null : 'link'))
              }
              className={toolbarBtnClass}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Insert Table"
              aria-label="Insert Table"
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() =>
                setActivePopover((curr) => (curr === 'table' ? null : 'table'))
              }
              className={toolbarBtnClass}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Insert Horizontal Divider"
              aria-label="Insert Horizontal Divider"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('insertHorizontalRule')}
              className={toolbarBtnClass}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Clear Formatting"
              aria-label="Clear Formatting"
              disabled={sourceMode}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execFormatCommand('removeFormat')}
              className={toolbarBtnClass}
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {/* Upload Multiple Images Inline */}
            <button
              type="button"
              disabled={isUploadingImages}
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() => multiImageInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-[#A59B22] bg-[#0D111F] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#19213D] disabled:opacity-50 dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isUploadingImages ? 'Adding...' : 'Insert Images'}
              </span>
            </button>
            <input
              ref={multiImageInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={handleMultiImageFilesSelected}
              className="sr-only"
              aria-label="Upload one or multiple images into blog article"
            />

            <button
              type="button"
              title="Insert Image from URL"
              onMouseDown={(e) => {
                e.preventDefault();
                captureSelection();
              }}
              onClick={() =>
                setActivePopover((curr) =>
                  curr === 'imageUrl' ? null : 'imageUrl'
                )
              }
              className="inline-flex h-8 items-center gap-1 rounded-sm border border-[#DED6C1] bg-white px-2 text-xs font-medium text-[#181C2E] hover:border-[#9A7B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#EAE6D7]"
            >
              Image URL
            </button>

            <button
              type="button"
              onClick={handleToggleSourceMode}
              title="Toggle HTML / Source View"
              className={`ml-auto inline-flex h-8 items-center gap-1 rounded-sm border px-2.5 text-xs font-medium transition-colors ${
                sourceMode
                  ? 'border-[#9A7B22] bg-[#0D111F] text-[#D6BA59]'
                  : 'border-[#DED6C1] bg-white text-[#4A4D5A] hover:border-[#9A7B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#C5C8D8]'
              }`}
            >
              <FileCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sourceMode ? 'Word View' : 'HTML'}</span>
            </button>
          </div>
        </div>

        {/* Contextual Toolbar Popovers */}
        {activePopover === 'textColor' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
            <span className="font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
              Text Color:
            </span>
            {TEXT_COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  execFormatCommand('foreColor', swatch.value);
                  setActivePopover(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#DED6C1] px-2 py-1 hover:border-[#9A7B22] dark:border-[#2F3550]"
              >
                <span
                  className="h-3 w-3 rounded-full border border-black/15"
                  style={{ backgroundColor: swatch.value }}
                />
                <span className="text-[#181C2E] dark:text-[#EAE6D7]">
                  {swatch.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {activePopover === 'highlight' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
            <span className="font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
              Highlight:
            </span>
            {HIGHLIGHT_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  execFormatCommand('hiliteColor', swatch.value);
                  setActivePopover(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#DED6C1] px-2 py-1 hover:border-[#9A7B22] dark:border-[#2F3550]"
              >
                <span
                  className="h-3 w-3 rounded-sm border border-black/15"
                  style={{ backgroundColor: swatch.value }}
                />
                <span className="text-[#181C2E] dark:text-[#EAE6D7]">
                  {swatch.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {activePopover === 'link' && (
          <div className="mt-2 flex flex-wrap items-end gap-2 rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
            <div className="min-w-[180px] flex-1">
              <label className="block text-[11px] font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                Target URL
              </label>
              <input
                type="text"
                value={linkUrlInput}
                onChange={(e) => setLinkUrlInput(e.target.value)}
                placeholder="https://scriptgalaxy.in/pricing"
                className="mt-0.5 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-1.5 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
            <div className="min-w-[150px] flex-1">
              <label className="block text-[11px] font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                Display Text (optional)
              </label>
              <input
                type="text"
                value={linkTextInput}
                onChange={(e) => setLinkTextInput(e.target.value)}
                placeholder="Read SPF docs"
                className="mt-0.5 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-1.5 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
            <button
              type="button"
              onClick={handleInsertLinkSubmit}
              className="rounded-sm bg-[#0D111F] px-3 py-1.5 font-semibold text-white dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              Insert Link
            </button>
          </div>
        )}

        {activePopover === 'imageUrl' && (
          <div className="mt-2 flex flex-wrap items-end gap-2 rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
            <div className="min-w-[200px] flex-1">
              <label className="block text-[11px] font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                Image URL
              </label>
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://... or /assets/..."
                className="mt-0.5 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-1.5 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
            <div className="min-w-[160px] flex-1">
              <label className="block text-[11px] font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                Figure Caption (optional)
              </label>
              <input
                type="text"
                value={imageCaptionInput}
                onChange={(e) => setImageCaptionInput(e.target.value)}
                placeholder="Figure 1: DNS verification status"
                className="mt-0.5 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-1.5 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
            <button
              type="button"
              onClick={handleInsertImageUrlSubmit}
              className="rounded-sm bg-[#0D111F] px-3 py-1.5 font-semibold text-white dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              Insert Image
            </button>
          </div>
        )}

        {activePopover === 'table' && (
          <div className="mt-2 flex flex-wrap items-center gap-3 rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
            <label className="flex items-center gap-1.5 text-[#4A4D5A] dark:text-[#C5C8D8]">
              <span>Rows</span>
              <input
                type="number"
                min={2}
                max={8}
                value={tableRows}
                onChange={(e) => setTableRows(Number(e.target.value) || 3)}
                className="w-14 rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2 py-1 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-white"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#4A4D5A] dark:text-[#C5C8D8]">
              <span>Cols</span>
              <input
                type="number"
                min={2}
                max={6}
                value={tableCols}
                onChange={(e) => setTableCols(Number(e.target.value) || 3)}
                className="w-14 rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2 py-1 text-xs text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-white"
              />
            </label>
            <button
              type="button"
              onClick={handleInsertTableSubmit}
              className="rounded-sm bg-[#0D111F] px-3 py-1.5 font-semibold text-white dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              Insert Table
            </button>
          </div>
        )}
      </div>

      {/* Document Writing Canvas */}
      {sourceMode ? (
        <textarea
          aria-label="Blog article HTML source editor"
          rows={15}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono block w-full bg-white p-4 text-xs leading-relaxed text-[#181C2E] focus:outline-none dark:bg-[#141828] dark:text-[#F7F3E9]"
        />
      ) : (
        <div className="bg-[#EFE9DA] p-3 sm:p-5 dark:bg-[#0D111F]">
          <div
            ref={editorRef}
            role="textbox"
            aria-multiline="true"
            aria-label="Rich blog document editor"
            contentEditable
            suppressContentEditableWarning
            onInput={emitCurrentHtml}
            onBlur={captureSelection}
            onKeyUp={captureSelection}
            onMouseUp={captureSelection}
            className="mx-auto min-h-[380px] max-w-[740px] rounded-sm border border-[#DED6C1] bg-white px-6 py-7 text-sm leading-relaxed text-[#181C2E] shadow-sm focus:border-[#9A7B22] focus:outline-none [&>blockquote]:my-3 [&>blockquote]:border-l-4 [&>blockquote]:border-[#9A7B22] [&>blockquote]:bg-[#FAF6EA] [&>blockquote]:px-4 [&>blockquote]:py-2 [&>blockquote]:italic [&>figure]:my-4 [&>figure]:rounded-md [&>figure]:border [&>figure]:border-[#E5DEC9] [&>figure]:bg-[#FBF9F4] [&>figure]:p-2 [&>figure>figcaption]:mt-1.5 [&>figure>figcaption]:text-center [&>figure>figcaption]:text-xs [&>figure>figcaption]:text-[#5D6478] [&>figure>img]:mx-auto [&>figure>img]:max-h-72 [&>figure>img]:rounded-sm [&>figure>img]:object-contain [&>h1]:font-display [&>h1]:mt-4 [&>h1]:mb-2 [&>h1]:text-2xl [&>h1]:font-semibold [&>h2]:font-display [&>h2]:mt-4 [&>h2]:mb-2 [&>h2]:text-xl [&>h2]:font-semibold [&>h3]:font-display [&>h3]:mt-3 [&>h3]:mb-1.5 [&>h3]:text-lg [&>h3]:font-semibold [&>hr]:my-4 [&>hr]:border-[#DED7C6] [&>ol]:my-2 [&>ol]:list-decimal [&>ol]:pl-6 [&>p]:my-2 [&>pre]:my-3 [&>pre]:overflow-x-auto [&>pre]:rounded-md [&>pre]:bg-[#0D111F] [&>pre]:p-3 [&>pre]:font-mono [&>pre]:text-xs [&>pre]:text-[#F5F2EA] [&>ul]:my-2 [&>ul]:list-disc [&>ul]:pl-6 [&_a]:text-[#85691B] [&_a]:underline [&_code]:rounded [&_code]:bg-[#F4F0E5] [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.88em] [&_img]:my-3 [&_img]:max-h-72 [&_img]:rounded-sm [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[#DED7C6] [&_td]:p-2 [&_th]:border [&_th]:border-[#DED7C6] [&_th]:bg-[#F4F0E5] [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold"
          />
        </div>
      )}

      {/* Document Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED6C1] bg-[#F3EDE0] px-3.5 py-2 text-[11px] text-[#4A4D5A] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#C5C8D8]">
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span>{words} words</span>
          <span>·</span>
          <span>{characters} chars</span>
          <span>·</span>
          <span>~{autoReadMinutes} min read</span>
        </div>
        {onSyncReadTime && (
          <button
            type="button"
            onClick={() => onSyncReadTime(autoReadMinutes)}
            className="font-semibold text-[#736A0E] underline underline-offset-2 hover:text-[#111528] dark:text-[#D4C84A] dark:hover:text-white"
          >
            Sync Read Time ({autoReadMinutes}m)
          </button>
        )}
      </div>
    </div>
  );
}
