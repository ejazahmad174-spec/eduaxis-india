import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export const revalidate = 300;

type Article = {
  id: string;
  title: string;
  slug: string;
  language: string;
  category: string | null;
  excerpt: string | null;
  content: string;
  featured_image_url: string | null;
  author_name: string | null;
  published_at: string | null;
  created_at: string;
};

type ContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'divider' }
  | { type: 'bullets'; items: string[] }
  | { type: 'numbered'; items: string[] };

function parseArticleContent(content: string): ContentBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ContentBlock[] = [];
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    const text = paragraphLines.join(' ').trim();
    if (text) blocks.push({ type: 'paragraph', text });
    paragraphLines = [];
  };

  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index];
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      index += 1;
      continue;
    }

    if (/^HEADING:\s*/i.test(line)) {
      flushParagraph();
      const heading = line.replace(/^HEADING:\s*/i, '').trim();
      if (heading) blocks.push({ type: 'heading', text: heading });
      index += 1;
      continue;
    }

    if (/^---+$/.test(line)) {
      flushParagraph();
      blocks.push({ type: 'divider' });
      index += 1;
      continue;
    }

    if (/^[•*-]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (index < lines.length && /^[•*-]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[•*-]\s+/, ''));
        index += 1;
      }
      blocks.push({ type: 'bullets', items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+[.)]\s+/, ''));
        index += 1;
      }
      blocks.push({ type: 'numbered', items });
      continue;
    }

    paragraphLines.push(line);
    index += 1;
  }

  flushParagraph();
  return blocks;
}


type BlogArticlePageProps = {
  params: Promise<{ id: string }> | { id: string };
};

async function getPublishedArticle(slug: string): Promise<Article | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("blog_articles")
    .select("id,title,slug,language,category,excerpt,content,featured_image_url,author_name,published_at,created_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("Published blog article query failed:", error.message);
    return null;
  }

  return data as Article | null;
}

function articleDescription(article: Article): string {
  const source = article.excerpt || article.content || "";
  const cleaned = source.replace(/\\s+/g, " ").trim();
  return cleaned.length > 160 ? cleaned.slice(0, 157).trimEnd() + "..." : cleaned;
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const { id } = await params;
  const article = await getPublishedArticle(id);

  if (!article) {
    return {
      title: "Article Not Found | EduAxis India",
      robots: { index: false, follow: true },
    };
  }

  const url = `https://eduaxisindia.com/blogs/${encodeURIComponent(article.slug)}`;
  const description = articleDescription(article);

  return {
    title: `${article.title} | EduAxis India`,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.title,
      description,
      url,
      type: "article",
      publishedTime: article.published_at || article.created_at,
      images: article.featured_image_url ? [article.featured_image_url] : undefined,
    },
    twitter: {
      card: article.featured_image_url ? "summary_large_image" : "summary",
      title: article.title,
      description,
      images: article.featured_image_url ? [article.featured_image_url] : undefined,
    },
  };
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const { id } = await params;
  const article = await getPublishedArticle(id);

  if (!article) notFound();

  const isUrdu = article.language === 'Urdu';
  const direction = isUrdu ? 'rtl' : 'ltr';

  const formattedDate = new Date(
    article.published_at || article.created_at
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const contentBlocks = parseArticleContent(article.content);

  return (
    <main className="articlePage">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: article.title,
            description: articleDescription(article),
            datePublished: article.published_at || article.created_at,
            author: {
              "@type": "Person",
              name: article.author_name || "EduAxis India Editorial Team",
            },
            publisher: {
              "@type": "Organization",
              name: "EduAxis India",
              url: "https://eduaxisindia.com",
            },
            mainEntityOfPage: `https://eduaxisindia.com/blogs/${encodeURIComponent(article.slug)}`,
            image: article.featured_image_url || undefined,
            inLanguage:
              article.language === "Hindi"
                ? "hi-IN"
                : article.language === "Urdu"
                  ? "ur"
                  : "en-IN",
          }).replace(/</g, "\\u003c"),
        }}
      />
      <div className="articleContainer">
        <Link href="/blogs" className="backLink">
          ← Back to Blog
        </Link>

        <div className="articleMeta">
          {article.category && <span>{article.category}</span>}
          <span>{article.language}</span>
          <span>{formattedDate}</span>
        </div>

        <h1 dir={direction}>{article.title}</h1>

        {article.excerpt && (
          <p className="articleExcerpt" dir={direction}>
            {article.excerpt}
          </p>
        )}

        {article.featured_image_url && (
          <img
            className="articleImage"
            src={article.featured_image_url}
            alt={article.title}
          />
        )}

        <div className="articleAuthor">
          By {article.author_name || 'EduAxis India Editorial Team'}
        </div>

        <div className="articleContent" dir={direction}>
          {contentBlocks.map((block, index) => {
            if (block.type === 'heading') {
              return <h2 key={index}>{block.text}</h2>;
            }

            if (block.type === 'divider') {
              return <hr key={index} />;
            }

            if (block.type === 'bullets') {
              return (
                <ul key={index}>
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              );
            }

            if (block.type === 'numbered') {
              return (
                <ol key={index}>
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ol>
              );
            }

            return <p key={index}>{block.text}</p>;
          })}
        </div>

        <div className="articleFooter">
          <Link href="/blogs" className="backLink">
            ← Explore More Articles
          </Link>
        </div>
      </div>

      <style jsx>{`
        .articlePage {
          min-height: 70vh;
          padding: 45px 20px 70px;
          background: #f7fafb;
        }

        .articleContainer {
          max-width: 850px;
          margin: 0 auto;
          background: #ffffff;
          padding: 40px;
          border-radius: 16px;
          box-shadow: 0 5px 25px rgba(16, 43, 70, 0.06);
        }

        .backLink {
          display: inline-block;
          color: #168f8c;
          text-decoration: none;
          font-weight: 600;
          margin-bottom: 25px;
        }

        .backLink:hover {
          text-decoration: underline;
        }

        .articleMeta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          color: #657789;
          font-size: 13px;
          margin-bottom: 18px;
        }

        .articleMeta span {
          background: #eef7f7;
          padding: 6px 11px;
          border-radius: 20px;
        }

        h1 {
          color: #102b46;
          font-size: clamp(30px, 5vw, 43px);
          line-height: 1.3;
          margin: 0 0 20px;
        }

        .articleExcerpt {
          color: #657789;
          font-size: 19px;
          line-height: 1.7;
          margin-bottom: 25px;
        }

        .articleImage {
          display: block;
          width: 100%;
          max-height: 430px;
          object-fit: cover;
          border-radius: 12px;
          margin: 15px 0 25px;
        }

        .articleAuthor {
          color: #657789;
          font-size: 14px;
          border-bottom: 1px solid #e2eaed;
          padding-bottom: 20px;
          margin-bottom: 25px;
        }

        .articleContent {
          color: #263b4d;
          font-size: 17px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        .articleContent p {
          margin: 0 0 20px;
          white-space: pre-wrap;
        }

        .articleContent h2 {
          color: #102b46;
          font-size: clamp(21px, 3vw, 27px);
          line-height: 1.4;
          margin: 30px 0 14px;
        }

        .articleContent ul,
        .articleContent ol {
          margin: 0 0 22px;
          padding-inline-start: 28px;
        }

        .articleContent li {
          padding-inline-start: 6px;
          margin-bottom: 9px;
        }

        .articleContent hr {
          border: 0;
          border-top: 1px solid #dce7e9;
          margin: 28px 0;
        }

        .articleFooter {
          margin-top: 35px;
          border-top: 1px solid #e2eaed;
          padding-top: 20px;
        }

        .articleFooter .backLink {
          margin-bottom: 0;
        }

        @media (max-width: 600px) {
          .articlePage {
            padding: 25px 12px 45px;
          }

          .articleContainer {
            padding: 24px 18px;
          }
        }
      `}</style>
    </main>
  );
}
