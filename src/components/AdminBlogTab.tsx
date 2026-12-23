import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  Globe,
  Images,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteBlogPost,
  optimizeImageFileForFirestore,
  saveBlogPost,
} from '../services/adminStore';
import type {
  BlogCategory,
  BlogGalleryImage,
  BlogPost,
  BlogPostStatus,
  RoutePath,
  SiteSeoSettings,
} from '../types/galaxyMail';
import {
  BLOG_CATEGORIES,
  createDocumentSlug,
  estimateReadTimeMinutes,
  isValidImageReference,
  slugifyBlogTitle,
} from '../utils/galaxyMailLogic';
import { RichWordEditor } from './RichWordEditor';

interface AdminBlogTabProps {
  blogPosts: BlogPost[];
  seoSettings: SiteSeoSettings;
  isBusy: boolean;
  onSetBusy: (busy: boolean) => void;
  onStatusNotice: (notice: { ok: boolean; message: string } | null) => void;
  onBlogPostsChange: (posts: BlogPost[]) => void;
  onNavigate: (route: RoutePath) => void;
}

export function AdminBlogTab({
  blogPosts,
  seoSettings,
  isBusy,
  onSetBusy,
  onStatusNotice,
  onBlogPostsChange,
  onNavigate,
}: AdminBlogTabProps) {
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editorSessionSeq, setEditorSessionSeq] = useState(0);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<BlogCategory>('Deliverability');
  const [status, setStatus] = useState<BlogPostStatus>('published');
  const [featured, setFeatured] = useState(false);
  const [authorName, setAuthorName] = useState('Ananya Sen');
  const [authorRole, setAuthorRole] = useState('Deliverability Architect');
  const [readTimeMinutes, setReadTimeMinutes] = useState('5');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<BlogGalleryImage[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [galleryCaptionInput, setGalleryCaptionInput] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');

  // Per-post SEO fields
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [ogImageUrl, setOgImageUrl] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [noIndex, setNoIndex] = useState(false);

  const [isOptimizingCover, setIsOptimizingCover] = useState(false);
  const [isOptimizingGallery, setIsOptimizingGallery] = useState(false);

  const insertImageInEditorRef = useRef<((url: string, caption?: string) => void) | null>(
    null
  );

  const resetForm = () => {
    setEditingPostId(null);
    setEditorSessionSeq((s) => s + 1);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setCategory('Deliverability');
    setStatus('published');
    setFeatured(false);
    setAuthorName('Ananya Sen');
    setAuthorRole('Deliverability Architect');
    setReadTimeMinutes('5');
    setCoverImageUrl('');
    setGalleryImages([]);
    setGalleryUrlInput('');
    setGalleryCaptionInput('');
    setExcerpt('');
    setContent('');
    setMetaTitle('');
    setMetaDescription('');
    setFocusKeyword('');
    setOgImageUrl('');
    setCanonicalUrl('');
    setNoIndex(false);
  };

  const loadPostIntoForm = (post: BlogPost) => {
    setEditingPostId(post.id);
    setEditorSessionSeq((s) => s + 1);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugTouched(true);
    setCategory(post.category);
    setStatus(post.status);
    setFeatured(post.featured);
    setAuthorName(post.authorName);
    setAuthorRole(post.authorRole);
    setReadTimeMinutes(String(post.readTimeMinutes));
    setCoverImageUrl(post.coverImageUrl);
    setGalleryImages(Array.isArray(post.galleryImages) ? post.galleryImages : []);
    setGalleryUrlInput('');
    setGalleryCaptionInput('');
    setExcerpt(post.excerpt);
    setContent(post.content);
    setMetaTitle(post.seo.metaTitle || '');
    setMetaDescription(post.seo.metaDescription || '');
    setFocusKeyword(post.seo.focusKeyword || '');
    setOgImageUrl(post.seo.ogImageUrl || '');
    setCanonicalUrl(post.seo.canonicalUrl || '');
    setNoIndex(Boolean(post.seo.noIndex));
    onStatusNotice(null);
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!editingPostId && !slugTouched) {
      setSlug(slugifyBlogTitle(nextTitle));
    }
  };

  const handleCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onStatusNotice(null);
    setIsOptimizingCover(true);
    try {
      const optimized = await optimizeImageFileForFirestore(file, {
        maxWidth: 1400,
      });
      setCoverImageUrl(optimized);
      onStatusNotice({
        ok: true,
        message: `Prepared blog cover image "${file.name}" (${Math.round(
          optimized.length / 1024
        )} KB).`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Could not optimize cover image.',
      });
    } finally {
      setIsOptimizingCover(false);
      event.target.value = '';
    }
  };

  const appendGalleryItems = (items: { url: string; caption: string }[]) => {
    setGalleryImages((prev) => {
      const next = [...prev];
      for (const item of items) {
        if (next.length >= 12) break;
        if (!item.url.trim()) continue;
        if (next.some((existing) => existing.url === item.url)) continue;
        next.push({
          id: createDocumentSlug('fig', item.caption || 'image'),
          url: item.url.trim(),
          caption: item.caption.trim().slice(0, 200),
        });
      }
      return next;
    });
  };

  const handleMultiGalleryUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 12 - galleryImages.length;
    if (remainingSlots <= 0) {
      onStatusNotice({
        ok: false,
        message: 'Maximum of 12 gallery images reached for this article.',
      });
      return;
    }

    onStatusNotice(null);
    setIsOptimizingGallery(true);
    const prepared: { url: string; caption: string }[] = [];

    try {
      for (const file of files.slice(0, remainingSlots)) {
        const optimized = await optimizeImageFileForFirestore(file, {
          maxWidth: 1200,
          targetMaxBytes: 150000,
        });
        const cleanCaption = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim()
          .slice(0, 120);
        prepared.push({ url: optimized, caption: cleanCaption });
      }
      appendGalleryItems(prepared);
      onStatusNotice({
        ok: true,
        message: `Added ${prepared.length} image${
          prepared.length > 1 ? 's' : ''
        } to article gallery. Click "Insert in Body" on any image to place it inline.`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Could not prepare gallery images.',
      });
    } finally {
      setIsOptimizingGallery(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const url = galleryUrlInput.trim();
    if (!url) return;
    if (!isValidImageReference(url)) {
      onStatusNotice({
        ok: false,
        message: 'Image URL must start with https://, http://, or /.',
      });
      return;
    }
    if (galleryImages.length >= 12) {
      onStatusNotice({
        ok: false,
        message: 'Maximum of 12 gallery images allowed per blog post.',
      });
      return;
    }
    appendGalleryItems([{ url, caption: galleryCaptionInput.trim() }]);
    setGalleryUrlInput('');
    setGalleryCaptionInput('');
    onStatusNotice(null);
  };

  const handleMoveGalleryImage = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= galleryImages.length) return;
    setGalleryImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const existing = editingPostId
        ? blogPosts.find((p) => p.id === editingPostId)
        : undefined;
      const nextPosts = await saveBlogPost(
        {
          id: editingPostId ?? undefined,
          slug: slug || slugifyBlogTitle(title),
          title,
          excerpt,
          content,
          coverImageUrl,
          galleryImages,
          category,
          authorName,
          authorRole,
          readTimeMinutes: Number(readTimeMinutes) || estimateReadTimeMinutes(content),
          status,
          featured,
          publishedAt: existing?.publishedAt,
          seo: {
            metaTitle,
            metaDescription,
            focusKeyword,
            ogImageUrl,
            canonicalUrl,
            noIndex,
          },
        },
        blogPosts
      );
      onBlogPostsChange(nextPosts);
      onStatusNotice({
        ok: true,
        message: editingPostId
          ? `Updated blog article "${title}".`
          : status === 'published'
          ? `Published article "${title}" to /blog and /sitemap.xml.`
          : `Saved draft article "${title}".`,
      });
      resetForm();
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to save blog post.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const nextPosts = await deleteBlogPost(post.id);
      onBlogPostsChange(nextPosts);
      if (editingPostId === post.id) {
        resetForm();
      }
      onStatusNotice({
        ok: true,
        message: `Deleted blog article "${post.title}".`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to delete blog post.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const previewTitleRaw = (metaTitle || title || 'Article Headline').trim();
  const previewTitle = seoSettings.titleSuffix
    ? `${previewTitleRaw} ${seoSettings.titleSuffix}`
    : previewTitleRaw;
  const previewDesc = (
    metaDescription ||
    excerpt ||
    'Write a concise meta description (120–160 chars) to improve Google Search click-through rate.'
  ).trim();
  const previewHost = (seoSettings.baseUrl || 'https://scriptgalaxy.in').replace(
    /\/+$/,
    ''
  );
  const previewSlug = slug || slugifyBlogTitle(title) || 'article-slug';

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Authoring + MS Word Document Editor + Multi-Image Gallery + Per-Post SEO */}
      <form
        onSubmit={handleSave}
        className="min-w-0 space-y-5 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-8 dark:border-[#2F3550] dark:bg-[#1D2134]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText
              className="h-5 w-5 text-[#736A0E] dark:text-[#D4C84A]"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
              {editingPostId ? 'Edit Blog Article & SEO' : 'Write New Blog Article'}
            </h2>
          </div>
          {editingPostId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#736A0E] underline underline-offset-4 dark:text-[#D4C84A]"
            >
              + New Blank Article
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="admin-blog-title"
            className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
          >
            Article Title
          </label>
          <input
            id="admin-blog-title"
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="e.g. Complete DMARC Alignment Guide for SaaS Newsletters"
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-blog-slug"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                URL Slug (/blog/...)
              </label>
              <button
                type="button"
                onClick={() => {
                  setSlug(slugifyBlogTitle(title));
                  setSlugTouched(true);
                }}
                className="text-[11px] font-semibold text-[#736A0E] hover:underline dark:text-[#D4C84A]"
              >
                Auto from title
              </button>
            </div>
            <input
              id="admin-blog-slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              placeholder="dmarc-alignment-guide"
              className="font-mono mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-blog-category"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Category
              </label>
              <select
                id="admin-blog-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as BlogCategory)}
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-blog-status"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Status
              </label>
              <select
                id="admin-blog-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as BlogPostStatus)}
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="admin-blog-author"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Author Name
            </label>
            <input
              id="admin-blog-author"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-blog-role"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Author Role
            </label>
            <input
              id="admin-blog-role"
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-blog-readtime"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Read Time (min)
              </label>
              <button
                type="button"
                onClick={() =>
                  setReadTimeMinutes(String(estimateReadTimeMinutes(content)))
                }
                className="text-[11px] font-semibold text-[#736A0E] hover:underline dark:text-[#D4C84A]"
              >
                Auto-calc
              </button>
            </div>
            <input
              id="admin-blog-readtime"
              type="number"
              min={1}
              max={120}
              value={readTimeMinutes}
              onChange={(e) => setReadTimeMinutes(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        {/* Cover Image Upload & URL */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="admin-blog-cover-file"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Lead Cover Image (16:9 / 4:3)
            </label>
            <label
              htmlFor="admin-blog-cover-file"
              className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-[#A59B22] bg-[#FFFBEF] px-3 py-2.5 text-xs font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:border-[#D4C84A]/60 dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:bg-[#23283F]"
            >
              <Upload
                className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]"
                aria-hidden="true"
              />
              <span>{isOptimizingCover ? 'Optimizing...' : 'Upload Cover Image'}</span>
            </label>
            <input
              id="admin-blog-cover-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleCoverUpload}
              className="sr-only"
            />
          </div>
          <div className="sm:col-span-7">
            <label
              htmlFor="admin-blog-cover-url"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Or Paste Cover Image URL
            </label>
            <input
              id="admin-blog-cover-url"
              type="text"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="/src/assets/images/blog_dns_authentication_...jpg"
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        {coverImageUrl && (
          <div className="overflow-hidden rounded-sm border border-[#E5DEC9] bg-[#FFFBEF] p-2 dark:border-[#2F3550] dark:bg-[#161928]">
            <img
              src={coverImageUrl}
              alt="Blog cover preview"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] max-h-44 w-full rounded-sm object-cover"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="admin-blog-excerpt"
            className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
          >
            Article Summary / Excerpt
          </label>
          <textarea
            id="admin-blog-excerpt"
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Concise summary displayed on Blog cards and used as fallback meta description..."
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
          />
        </div>

        {/* MS Word-Style Rich Document Editor */}
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
              Article Document Editor (Word-Style Formatting &amp; Inline Images)
            </span>
            <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
              Supports headings, colors, highlights, tables, lists &amp; multi-image insert
            </span>
          </div>

          <RichWordEditor
            value={content}
            editorInstanceKey={`${editingPostId || 'new'}-${editorSessionSeq}`}
            onChange={setContent}
            onSyncReadTime={(mins) => setReadTimeMinutes(String(mins))}
            onAlsoAddGalleryImages={appendGalleryItems}
            onRegisterInsertImage={(fn) => {
              insertImageInEditorRef.current = fn;
            }}
            onStatusNotice={onStatusNotice}
          />
        </div>

        {/* Multiple Blog Images & Gallery Manager */}
        <div className="space-y-4 rounded-sm border border-[#DED6C1] bg-[#FAF6EA] p-4 dark:border-[#2F3550] dark:bg-[#161928]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Images
                className="h-4 w-4 text-[#736A0E] dark:text-[#D4C84A]"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold tracking-wider text-[#181C2E] uppercase dark:text-[#F7F3E9]">
                Multiple Blog Images &amp; Article Gallery ({galleryImages.length}/12)
              </h3>
            </div>
            <label
              htmlFor="admin-blog-multi-gallery-file"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#A59B22] bg-[#0D111F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#19213D] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isOptimizingGallery
                  ? 'Optimizing...'
                  : 'Upload Multiple Images'}
              </span>
            </label>
            <input
              id="admin-blog-multi-gallery-file"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={handleMultiGalleryUpload}
              className="sr-only"
            />
          </div>

          <p className="text-xs text-[#5D6478] dark:text-[#98A2BE]">
            Select multiple screenshots or diagrams at once. Each image appears in the
            article&apos;s Visual Figures Gallery and can be inserted directly at your cursor inside
            the Word editor.
          </p>

          {/* Add Gallery Image by URL */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Paste image URL (https://... or /assets/...)"
              aria-label="Gallery image URL"
              className="rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none sm:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
            />
            <input
              type="text"
              value={galleryCaptionInput}
              onChange={(e) => setGalleryCaptionInput(e.target.value)}
              placeholder="Optional caption..."
              aria-label="Gallery image caption"
              className="rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none sm:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
            />
            <button
              type="button"
              onClick={handleAddGalleryUrl}
              className="inline-flex items-center justify-center gap-1 rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs font-semibold text-[#181C2E] hover:border-[#9A7B22] sm:col-span-2 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#D6BA59]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>

          {galleryImages.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {galleryImages.map((img, idx) => (
                <div
                  key={img.id}
                  className="flex flex-col justify-between gap-2.5 rounded-sm border border-[#DED6C1] bg-white p-3 dark:border-[#2F3550] dark:bg-[#1D2134]"
                >
                  <div className="flex gap-3">
                    <img
                      src={img.url}
                      alt={img.caption || `Article image ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-16 w-20 shrink-0 rounded-sm border border-[#E5DEC9] object-cover dark:border-[#2F3550]"
                    />
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`gallery-cap-${img.id}`}
                        className="block text-[11px] font-medium text-[#5D6478] dark:text-[#98A2BE]"
                      >
                        Figure #{idx + 1} Caption
                      </label>
                      <input
                        id={`gallery-cap-${img.id}`}
                        type="text"
                        value={img.caption}
                        onChange={(e) =>
                          setGalleryImages((prev) =>
                            prev.map((item) =>
                              item.id === img.id
                                ? { ...item, caption: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Describe this figure..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-1 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#F0EAE0] pt-2 dark:border-[#2C314A]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveGalleryImage(idx, -1)}
                        aria-label="Move image earlier"
                        className="rounded-sm border border-[#DED6C1] p-1 text-[#4A4D5A] hover:bg-[#F3EDE0] disabled:opacity-40 dark:border-[#2F3550] dark:text-[#C5C8D8]"
                      >
                        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === galleryImages.length - 1}
                        onClick={() => handleMoveGalleryImage(idx, 1)}
                        aria-label="Move image later"
                        className="rounded-sm border border-[#DED6C1] p-1 text-[#4A4D5A] hover:bg-[#F3EDE0] disabled:opacity-40 dark:border-[#2F3550] dark:text-[#C5C8D8]"
                      >
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          insertImageInEditorRef.current?.(img.url, img.caption)
                        }
                        className="rounded-sm border border-[#A59B22] bg-[#FAF6EA] px-2 py-1 text-[11px] font-semibold text-[#736A0E] hover:bg-[#F3EDE0] dark:border-[#D6BA59]/60 dark:bg-[#161928] dark:text-[#D6BA59]"
                      >
                        Insert in Body
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryImages((prev) =>
                            prev.filter((item) => item.id !== img.id)
                          )
                        }
                        className="rounded-sm border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#181C2E] dark:text-[#EAE6D7]">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-[#A59B22]"
          />
          <span>Feature as lead article at top of Blog page</span>
        </label>

        {/* Per-Post Google SEO Controls */}
        <div className="space-y-4 rounded-sm border border-[#DED6C1] bg-[#FAF6EA] p-4 dark:border-[#2F3550] dark:bg-[#161928]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe
                className="h-4 w-4 text-[#736A0E] dark:text-[#D4C84A]"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold tracking-wider text-[#181C2E] uppercase dark:text-[#F7F3E9]">
                Google Search &amp; Social SEO Settings
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!metaTitle && title) setMetaTitle(title.slice(0, 60));
                if (!metaDescription && excerpt)
                  setMetaDescription(excerpt.slice(0, 158));
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#736A0E] hover:underline dark:text-[#D4C84A]"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Fill from article</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-blog-seo-title"
                  className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                >
                  SEO Meta Title
                </label>
                <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                  {(metaTitle || title).length}/60 ideal
                </span>
              </div>
              <input
                id="admin-blog-seo-title"
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Defaults to article title"
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-blog-seo-keyword"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Focus Keyword
              </label>
              <input
                id="admin-blog-seo-keyword"
                type="text"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                placeholder="e.g. DMARC alignment guide"
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-blog-seo-desc"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Meta Description
              </label>
              <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                {(metaDescription || excerpt).length}/160 ideal
              </span>
            </div>
            <textarea
              id="admin-blog-seo-desc"
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Defaults to article excerpt if left blank"
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="admin-blog-seo-og"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Custom Social OG Image URL (optional)
              </label>
              <input
                id="admin-blog-seo-og"
                type="text"
                value={ogImageUrl}
                onChange={(e) => setOgImageUrl(e.target.value)}
                placeholder="Defaults to cover image"
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-blog-seo-canonical"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Canonical URL Override (optional)
              </label>
              <input
                id="admin-blog-seo-canonical"
                type="text"
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                placeholder={`${previewHost}/blog/${previewSlug}`}
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
            <input
              type="checkbox"
              checked={noIndex}
              onChange={(e) => setNoIndex(e.target.checked)}
              className="h-4 w-4 accent-[#A59B22]"
            />
            <span>Hide from Google index &amp; sitemap (noindex)</span>
          </label>

          {/* Live Google SERP Preview */}
          <div className="rounded-sm border border-[#E2DAC3] bg-white p-3.5 dark:border-[#2F3550] dark:bg-[#1D2134]">
            <p className="text-[11px] font-semibold tracking-wider text-[#646775] uppercase dark:text-[#A0A5B8]">
              Live Google Search Snippet Preview
            </p>
            <p className="font-mono mt-1.5 truncate text-[11px] text-[#4A4D5A] dark:text-[#A0A5B8]">
              {previewHost} › blog › {previewSlug}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-[#1a0dab] dark:text-[#8ab4f8]">
              {previewTitle}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#4d5156] dark:text-[#bdc1c6]">
              {previewDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="submit"
            disabled={isBusy || isOptimizingCover || isOptimizingGallery}
            className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
          >
            {editingPostId ? 'Update Blog Article' : 'Save Blog Article'}
          </button>
          {editingPostId && (
            <button
              type="button"
              onClick={resetForm}
              className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Blog Articles List */}
      <div className="min-w-0 space-y-4 xl:col-span-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
            Blog Articles ({blogPosts.length})
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#736A0E] underline underline-offset-4 dark:text-[#D4C84A]"
          >
            <span>Open Public Blog</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          {blogPosts.map((post) => (
            <div
              key={post.id}
              className="rounded-md border border-[#E2DAC3] bg-white p-4 dark:border-[#2F3550] dark:bg-[#1D2134]"
            >
              <div className="flex gap-3.5">
                {post.coverImageUrl && (
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 shrink-0 rounded-sm border border-[#E5DEC9] object-cover dark:border-[#2F3550]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`rounded-sm px-2 py-0.5 font-semibold ${
                        post.status === 'published'
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    {post.featured && (
                      <span className="rounded-sm bg-[#161928] px-2 py-0.5 font-semibold text-[#D4C84A]">
                        Featured
                      </span>
                    )}
                    <span className="font-semibold text-[#736A0E] dark:text-[#D4C84A]">
                      {post.category}
                    </span>
                    <span className="font-mono text-[#646775] dark:text-[#A0A5B8]">
                      {post.readTimeMinutes}m
                    </span>
                    {post.galleryImages && post.galleryImages.length > 0 && (
                      <span className="font-mono text-[#646775] dark:text-[#A0A5B8]">
                        · {post.galleryImages.length} img
                      </span>
                    )}
                  </div>

                  <h4 className="font-display mt-1.5 text-base font-semibold leading-snug text-[#181C2E] dark:text-[#F7F3E9]">
                    {post.title}
                  </h4>

                  <p className="font-mono mt-1 truncate text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                    /blog/{post.slug}
                    {post.seo.focusKeyword ? ` · Key: ${post.seo.focusKeyword}` : ''}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[#F0EAE0] pt-3 dark:border-[#2C314A]">
                {post.status === 'published' && (
                  <button
                    type="button"
                    onClick={() => onNavigate(`/blog/${post.slug}`)}
                    className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-2.5 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => loadPostIntoForm(post)}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-2.5 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(post)}
                  className="inline-flex items-center gap-1 rounded-sm border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
