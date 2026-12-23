import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Image as ImageIcon,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import type { BlogCategory, BlogPost, RoutePath } from '../types/galaxyMail';
import { BLOG_CATEGORIES, getPublishedBlogPosts } from '../utils/galaxyMailLogic';
import { PageHeaderBand } from './PageHeaderBand';
import { RichArticleContent } from './RichArticleContent';

interface BlogSectionProps {
  posts: BlogPost[];
  activeSlug: string | null;
  onNavigate: (route: RoutePath) => void;
  onStartTrialClick: () => void;
}

type FilterCategory = 'All' | BlogCategory;

function formatEditorialDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

function ArticleCoverImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
}: {
  src: string;
  alt: string;
  aspectClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex ${aspectClass} w-full flex-col items-center justify-center bg-gradient-to-br from-[#F4F0E5] to-[#E7E1D3] p-6 text-center dark:from-[#12182D] dark:to-[#090C16]`}
      >
        <ImageIcon className="h-7 w-7 text-[#9A7B22] dark:text-[#D6BA59]" aria-hidden="true" />
        <p className="mt-2 max-w-xs text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]">
          {alt}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F4F0E5] dark:bg-[#090C16] ${aspectClass}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
      />
    </div>
  );
}

export function BlogSection({
  posts,
  activeSlug,
  onNavigate,
  onStartTrialClick,
}: BlogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption: string;
  } | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxImage]);

  const publishedPosts = useMemo(() => getPublishedBlogPosts(posts), [posts]);

  const activeArticle = useMemo(() => {
    if (!activeSlug) return null;
    const normalized = activeSlug.trim().toLowerCase();
    return (
      publishedPosts.find((post) => post.slug.toLowerCase() === normalized) ?? null
    );
  }, [activeSlug, publishedPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPosts.filter((post) => {
      const categoryOk =
        selectedCategory === 'All' || post.category === selectedCategory;
      if (!categoryOk) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.seo.focusKeyword.toLowerCase().includes(q)
      );
    });
  }, [publishedPosts, selectedCategory, searchQuery]);

  // Article Reader View (/blog/:slug)
  if (activeSlug !== null) {
    if (!activeArticle) {
      return (
        <>
          <PageHeaderBand
            eyebrow="Editorial Blog"
            title="Article not found"
            subtitle="The requested guide may have been moved to draft or its URL slug was updated."
          />
          <section className="gm-gloss-canvas py-16">
            <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
              <BookOpen
                className="mx-auto h-10 w-10 text-[#9A7B22] dark:text-[#D6BA59]"
                aria-hidden="true"
              />
              <h2 className="font-display mt-4 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Return to all deliverability guides
              </h2>
              <p className="mt-2 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                Browse published engineering notes on SPF, DKIM, DMARC, warm-up pacing,
                and list hygiene.
              </p>
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/blog');
                }}
                className="gm-btn gm-gloss-btn-dark mt-6 inline-flex items-center gap-2 rounded-md px-5 py-3 text-xs font-semibold dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Blog</span>
              </a>
            </div>
          </section>
        </>
      );
    }

    const relatedPosts = publishedPosts
      .filter((p) => p.id !== activeArticle.id)
      .slice(0, 2);
    const galleryImages = activeArticle.galleryImages ?? [];

    return (
      <article className="gm-gloss-canvas border-b border-[#E7E1D3] dark:border-[#242C47]">
        {/* Editorial Article Header */}
        <header className="gm-gloss-canvas-alt border-b border-[#E7E1D3] py-12 sm:py-16 dark:border-[#242C47]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs text-[#5D6478] dark:text-[#98A2BE]"
            >
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="transition-colors hover:text-[#111528] dark:hover:text-white"
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/blog');
                }}
                className="transition-colors hover:text-[#111528] dark:hover:text-white"
              >
                Blog
              </a>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#85691B] dark:text-[#D6BA59]">
                {activeArticle.category}
              </span>
            </nav>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[#5D6478] dark:text-[#98A2BE]">
              <span className="font-semibold text-[#85691B] dark:text-[#D6BA59]">
                {activeArticle.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {activeArticle.readTimeMinutes} min read
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={activeArticle.publishedAt}>
                {formatEditorialDate(activeArticle.publishedAt)}
              </time>
            </div>

            <h1 className="font-display mt-3 [text-wrap:balance] text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.08] font-semibold tracking-tight text-[#111528] dark:text-[#F5F2EA]">
              {activeArticle.title}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4D5366] sm:text-lg dark:text-[#B8C0D6]">
              {activeArticle.excerpt}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#DED7C6] pt-5 dark:border-[#242C47]">
              <div className="text-xs">
                <p className="font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  {activeArticle.authorName}
                </p>
                <p className="mt-0.5 text-[#5D6478] dark:text-[#98A2BE]">
                  {activeArticle.authorRole}
                </p>
              </div>
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/blog');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111528] underline decoration-[#9A7B22] underline-offset-4 hover:text-[#85691B] dark:text-[#D6BA59] dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All articles</span>
              </a>
            </div>
          </div>
        </header>

        {/* Article Body, Cover Image & Visual Figures Gallery */}
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {activeArticle.coverImageUrl && (
            <div className="mb-10 overflow-hidden rounded-xl border border-[#DED7C6] dark:border-[#242C47]">
              <ArticleCoverImage
                src={activeArticle.coverImageUrl}
                alt={activeArticle.title}
                aspectClass="aspect-[16/9]"
              />
            </div>
          )}

          <RichArticleContent
            content={activeArticle.content}
            onImageClick={(url, alt) =>
              setLightboxImage({ url, caption: alt })
            }
          />

          {/* Multi-Image Article Gallery */}
          {galleryImages.length > 0 && (
            <section
              aria-label="Article visual figures"
              className="mx-auto mt-12 max-w-[68ch] border-t border-[#E7E1D3] pt-8 dark:border-[#242C47]"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Visual Figures &amp; Gallery
                </h2>
                <span className="font-mono text-xs text-[#5D6478] tabular-nums dark:text-[#98A2BE]">
                  {galleryImages.length} image{galleryImages.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {galleryImages.map((img, idx) => (
                  <figure
                    key={img.id}
                    className="gm-glass-card group overflow-hidden rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          url: img.url,
                          caption: img.caption || `Figure ${idx + 1}`,
                        })
                      }
                      aria-label={`Inspect ${img.caption || `Figure ${idx + 1}`}`}
                      className="relative block w-full cursor-zoom-in overflow-hidden bg-[#F4F0E5] dark:bg-[#090C16]"
                    >
                      <img
                        src={img.url}
                        alt={img.caption || `Figure ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md border border-[#242C47] bg-[#0D111F]/85 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Maximize2 className="h-3 w-3 text-[#D6BA59]" aria-hidden="true" />
                        <span>Expand</span>
                      </span>
                    </button>
                    {img.caption && (
                      <figcaption className="px-4 py-3 text-xs leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* Conversion Callout */}
          <div className="gm-glass-card mx-auto mt-14 flex max-w-[68ch] flex-col justify-between gap-4 rounded-xl p-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Ready to send from your verified domain?
              </p>
              <p className="mt-1 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                Configure SPF, DKIM, and DMARC in under three minutes with GalaxyMail.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartTrialClick}
              className="gm-btn gm-gloss-btn-dark whitespace-nowrap shrink-0 rounded-md px-5 py-3 text-xs font-semibold dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
            >
              Start Free Trial
            </button>
          </div>

          {/* Related Guides */}
          {relatedPosts.length > 0 && (
            <section
              aria-label="Related articles"
              className="mt-14 border-t border-[#E7E1D3] pt-10 dark:border-[#242C47]"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Continue reading
                </h2>
                <a
                  href="/blog"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/blog');
                  }}
                  className="text-xs font-semibold text-[#85691B] underline underline-offset-4 hover:text-[#111528] dark:text-[#D6BA59] dark:hover:text-white"
                >
                  View all guides
                </a>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                {relatedPosts.map((rel) => (
                  <a
                    key={rel.id}
                    href={`/blog/${rel.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blog/${rel.slug}`);
                    }}
                    className="gm-glass-card group flex flex-col overflow-hidden rounded-xl transition-all hover:border-[#9A7B22] dark:hover:border-[#D6BA59]"
                  >
                    <ArticleCoverImage src={rel.coverImageUrl} alt={rel.title} />
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                          <span className="font-semibold text-[#85691B] dark:text-[#D6BA59]">
                            {rel.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {rel.readTimeMinutes} min read
                          </span>
                        </div>
                        <h3 className="font-display mt-2 text-lg font-semibold text-[#111528] transition-colors group-hover:text-[#85691B] dark:text-[#F5F2EA] dark:group-hover:text-[#D6BA59]">
                          {rel.title}
                        </h3>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111528] dark:text-[#D6BA59]">
                        <span>Read article</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Image Lightbox Modal */}
        {lightboxImage && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.caption}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F1E]/85 p-4 backdrop-blur-xs"
            onClick={() => setLightboxImage(null)}
          >
            <div
              className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-xl border border-[#242C47] bg-[#0D111F] text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#242C47] px-5 py-3.5">
                <p className="truncate text-sm font-semibold text-white">
                  {lightboxImage.caption}
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close image preview"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#242C47] bg-[#151B2E] text-[#E8E4D8] transition-colors hover:border-[#D6BA59] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="max-h-[calc(92vh-4.5rem)] overflow-auto bg-[#090C16] p-3 sm:p-5">
                <img
                  src={lightboxImage.url}
                  alt={lightboxImage.caption}
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-[76vh] w-auto rounded-sm object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </article>
    );
  }

  // Blog Index View (/blog)
  const showFeaturedBanner =
    selectedCategory === 'All' &&
    searchQuery.trim() === '' &&
    filteredPosts.length > 0;
  const featuredPost = showFeaturedBanner ? filteredPosts[0] : null;
  const gridPosts = showFeaturedBanner ? filteredPosts.slice(1) : filteredPosts;

  return (
    <>
      <PageHeaderBand
        eyebrow="Deliverability Journal"
        title="Guides on DNS alignment, warm-up & inbox placement."
        subtitle="Practical engineering notes from the GalaxyMail team on authenticating domains, cleaning lists, and operating reliable email delivery pipelines."
      />

      <section
        id="blog"
        className="gm-gloss-canvas border-b border-[#E7E1D3] py-12 sm:py-16 dark:border-[#242C47]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Category Filter Bar & Search */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E7E1D3] pb-6 md:flex-row md:items-center dark:border-[#242C47]">
            <div
              role="tablist"
              aria-label="Filter articles by category"
              className="flex flex-wrap gap-1.5"
            >
              {(['All', ...BLOG_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`gm-btn whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-medium ${
                      active
                        ? 'gm-gloss-btn-dark font-semibold dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                        : 'gm-gloss-btn-light text-[#4D5366] hover:text-[#111528] dark:text-[#B8C0D6]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <label htmlFor="blog-search-input" className="sr-only">
                Search blog articles
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5D6478] dark:text-[#98A2BE]"
                aria-hidden="true"
              />
              <input
                id="blog-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SPF, warm-up, API..."
                className="w-full rounded-md border border-[#DED7C6] bg-white py-2 pr-3 pl-9 text-sm text-[#111528] placeholder:text-[#7A8196] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#F5F2EA] dark:placeholder:text-[#848FA9]"
              />
            </div>
          </div>

          {/* Featured Post Lead Card */}
          {featuredPost && (
            <div className="mt-8">
              <a
                href={`/blog/${featuredPost.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/blog/${featuredPost.slug}`);
                }}
                className="gm-glass-card group grid grid-cols-1 overflow-hidden rounded-xl transition-all hover:border-[#9A7B22] lg:grid-cols-12 dark:hover:border-[#D6BA59]"
              >
                <div className="min-w-0 lg:col-span-7">
                  <ArticleCoverImage
                    src={featuredPost.coverImageUrl}
                    alt={featuredPost.title}
                    aspectClass="aspect-[4/3] lg:h-full"
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                      <span className="font-semibold text-[#85691B] dark:text-[#D6BA59]">
                        Featured · {featuredPost.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {featuredPost.readTimeMinutes} min read
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={featuredPost.publishedAt}>
                        {formatEditorialDate(featuredPost.publishedAt)}
                      </time>
                    </div>

                    <h2 className="font-display mt-3 [text-wrap:balance] text-2xl leading-tight font-semibold text-[#111528] transition-colors group-hover:text-[#85691B] sm:text-3xl dark:text-[#F5F2EA] dark:group-hover:text-[#D6BA59]">
                      {featuredPost.title}
                    </h2>

                    <p className="mt-3 text-sm leading-relaxed text-[#4D5366] sm:text-base dark:text-[#B8C0D6]">
                      {featuredPost.excerpt}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#E7E1D3] pt-4 text-xs dark:border-[#242C47]">
                    <span className="text-[#4D5366] dark:text-[#B8C0D6]">
                      By {featuredPost.authorName} · {featuredPost.authorRole}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#111528] dark:text-[#D6BA59]">
                      <span>Read guide</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </a>
            </div>
          )}

          {/* Article Grid */}
          {filteredPosts.length === 0 ? (
            <div className="gm-glass-card mt-10 rounded-xl p-10 text-center">
              <BookOpen
                className="mx-auto h-8 w-8 text-[#9A7B22] dark:text-[#D6BA59]"
                aria-hidden="true"
              />
              <h2 className="font-display mt-3 text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                No matching articles found
              </h2>
              <p className="mt-1.5 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                Try a different keyword or clear the active category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="gm-btn gm-gloss-btn-dark mt-5 rounded-md px-4 py-2 text-xs font-semibold dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
              >
                Reset Filters
              </button>
            </div>
          ) : gridPosts.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/blog/${post.slug}`);
                  }}
                  className="gm-glass-card group flex flex-col overflow-hidden rounded-xl transition-all hover:border-[#9A7B22] dark:hover:border-[#D6BA59]"
                >
                  <ArticleCoverImage src={post.coverImageUrl} alt={post.title} />
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                        <span className="font-semibold text-[#85691B] dark:text-[#D6BA59]">
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {post.readTimeMinutes} min read
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={post.publishedAt}>
                          {formatEditorialDate(post.publishedAt)}
                        </time>
                      </div>

                      <h2 className="font-display mt-2.5 [text-wrap:balance] text-xl leading-snug font-semibold text-[#111528] transition-colors group-hover:text-[#85691B] dark:text-[#F5F2EA] dark:group-hover:text-[#D6BA59]">
                        {post.title}
                      </h2>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E7E1D3] pt-4 text-xs dark:border-[#242C47]">
                      <span className="truncate text-[#5D6478] dark:text-[#98A2BE]">
                        {post.authorName}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#111528] dark:text-[#D6BA59]">
                        <span>Read article</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
