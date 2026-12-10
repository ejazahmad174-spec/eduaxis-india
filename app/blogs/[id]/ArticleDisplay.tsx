'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import StudentNavigation from '@/components/student/StudentNavigation';
import type { ReactNode } from 'react';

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
  | { type: 'heading'; text: string; level: 2 | 3 }
  | { type: 'quote'; text: string }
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
    const line = lines[index].trim();
    if (!line) { flushParagraph(); index += 1; continue; }
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push({ type: 'heading', level: heading[1].length as 2 | 3, text: heading[2] });
      index += 1; continue;
    }
    if (/^HEADING:\s*/i.test(line)) {
      flushParagraph();
      blocks.push({ type: 'heading', level: 2, text: line.replace(/^HEADING:\s*/i, '').trim() });
      index += 1; continue;
    }
    if (/^---+$/.test(line)) { flushParagraph(); blocks.push({ type: 'divider' }); index += 1; continue; }
    if (/^>\s?/.test(line)) {
      flushParagraph();
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quote.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push({ type: 'quote', text: quote.join(' ') }); continue;
    }
    if (/^[•*-]\s+/.test(line)) {
      flushParagraph(); const items: string[] = [];
      while (index < lines.length && /^[•*-]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[•*-]\s+/, '')); index += 1;
      }
      blocks.push({ type: 'bullets', items }); continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      flushParagraph(); const items: string[] = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+[.)]\s+/, '')); index += 1;
      }
      blocks.push({ type: 'numbered', items }); continue;
    }
    paragraphLines.push(line); index += 1;
  }
  flushParagraph();
  return blocks;
}

function renderInline(text: string, keyPrefix = 'inline'): ReactNode[] {
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|__(.+?)__|\[size=(\d{1,2})\](.+?)\[\/size\]|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = keyPrefix + '-' + index++;
    if (match[1]) nodes.push(<strong key={key}>{renderInline(match[1], key)}</strong>);
    else if (match[2]) nodes.push(<em key={key}>{renderInline(match[2], key)}</em>);
    else if (match[3]) nodes.push(<u key={key}>{renderInline(match[3], key)}</u>);
    else if (match[4] && match[5]) {
      const size = Math.min(24, Math.max(12, Number(match[4])));
      nodes.push(<span key={key} style={{ fontSize: size + 'px' }}>{renderInline(match[5], key)}</span>);
    } else if (match[6] && match[7]) {
      nodes.push(<a key={key} href={match[7]} target="_blank" rel="noopener noreferrer">{match[6]}</a>);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export default function ArticleDisplay({ article }: { article: Article }) {
  const pathname = usePathname();
  const isStudentPortal = pathname.startsWith('/student/');
  const direction = article.language === 'Urdu' ? 'rtl' : 'ltr';
  const formattedDate = new Date(article.published_at || article.created_at).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const contentBlocks = parseArticleContent(article.content || '');

  return (
    <main className="articlePage">\n      <StudentNavigation />
      <div className="articleContainer">
        <Link href={isStudentPortal ? "/student/blogs" : "/blogs"} className="backLink">← Back to Blog</Link>
        <div className="articleMeta">
          {article.category && <span>{article.category}</span>}
          <span>{article.language}</span>
          <span>{formattedDate}</span>
        </div>
        <h1 dir={direction}>{article.title}</h1>
        {article.excerpt && <p className="articleExcerpt" dir={direction}>{article.excerpt}</p>}
        {article.featured_image_url && (
          <img className="articleImage" src={article.featured_image_url} alt={article.title} />
        )}
        <div className="articleAuthor">
          By {article.author_name || 'EduAxis India Editorial Team'}
        </div>
        <div className="articleContent" dir={direction}>
          {contentBlocks.map((block, index) => {
            if (block.type === 'heading') return block.level === 3 ? <h3 key={index}>{renderInline(block.text)}</h3> : <h2 key={index}>{renderInline(block.text)}</h2>;
            if (block.type === 'quote') return <blockquote key={index}>{renderInline(block.text)}</blockquote>;
            if (block.type === 'divider') return <hr key={index} />;
            if (block.type === 'bullets') return <ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}</ul>;
            if (block.type === 'numbered') return <ol key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}</ol>;
            return <p key={index}>{renderInline(block.text)}</p>;
          })}
        </div>
        <div className="articleFooter">
          <Link href="/blogs" className="backLink">← Explore More Articles</Link>
        </div>
      </div>
      <style jsx>{`
        .articlePage { min-height: 70vh; padding: 45px 20px 70px; background: #f7fafb; }
        .articleContainer { max-width: 850px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; box-shadow: 0 5px 25px rgba(16,43,70,.06); }
        .backLink { display: inline-block; color: #168f8c; text-decoration: none; font-weight: 600; margin-bottom: 25px; }
        .backLink:hover { text-decoration: underline; }
        .articleMeta { display: flex; flex-wrap: wrap; gap: 12px; color: #657789; font-size: 13px; margin-bottom: 18px; }
        .articleMeta span { background: #eef7f7; padding: 6px 11px; border-radius: 20px; }
        h1 { color: #102b46; font-size: clamp(30px,5vw,43px); line-height: 1.3; margin: 0 0 20px; }
        .articleExcerpt { color: #657789; font-size: 19px; line-height: 1.7; margin-bottom: 25px; }
        .articleImage { display: block; width: 100%; max-height: 430px; object-fit: cover; border-radius: 12px; margin: 15px 0 25px; }
        .articleAuthor { color: #657789; font-size: 14px; border-bottom: 1px solid #e2eaed; padding-bottom: 20px; margin-bottom: 25px; }
        .articleContent { color: #263b4d; font-size: 17px; line-height: 1.9; overflow-wrap: anywhere; }
        .articleContent p { margin: 0 0 20px; white-space: pre-wrap; }
        .articleContent h2 { color: #102b46; font-size: clamp(21px,3vw,27px); line-height: 1.4; margin: 30px 0 14px; }\n        .articleContent h3 { color: #183d57; font-size: clamp(18px,2.5vw,22px); line-height: 1.45; margin: 24px 0 12px; }\n        .articleContent blockquote { margin: 22px 0; padding: 14px 20px; border-inline-start: 4px solid #18a5a0; background: #f0f8f7; color: #466477; border-radius: 0 8px 8px 0; }\n        .articleContent a { color: #087f7b; text-decoration: underline; text-underline-offset: 3px; }
        .articleContent ul, .articleContent ol { margin: 0 0 22px; padding-inline-start: 28px; }
        .articleContent li { padding-inline-start: 6px; margin-bottom: 9px; }
        .articleContent hr { border: 0; border-top: 1px solid #dce7e9; margin: 28px 0; }
        .articleFooter { margin-top: 35px; border-top: 1px solid #e2eaed; padding-top: 20px; }
        .articleFooter .backLink { margin-bottom: 0; }
        @media (max-width: 600px) { .articlePage { padding: 25px 12px 45px; } .articleContainer { padding: 24px 18px; } }
      `}</style>
    </main>
  );
}
