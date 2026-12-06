"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import styles from "./current-affairs.module.css";

type CurrentAffairsItem = {
  id: string;
  title: string;
  title_hi: string | null;
  summary: string | null;
  summary_hi: string | null;
  key_facts: string[] | null;
  exam_relevance: string | null;
  content: string | null;
  category: string | null;
  main_section: string | null;
  topic_category: string | null;
  source_name: string | null;
  source_url: string;
  original_published_at: string | null;
  approved_at: string | null;
};

const sections = [
  { id: "daily-updates", number: "01", title: "Daily Current Affairs", description: "Today's updates, yesterday's updates, important news and date-wise archive.", icon: "▤" },
  { id: "analysis", number: "02", title: "News Analysis & Editorials", description: "Background, why in news, significance, challenges and way forward.", icon: "▥" },
  { id: "topic-wise", number: "03", title: "Topic-wise Current Affairs", description: "Explore important developments by subject and category.", icon: "◈" },
  { id: "monthly", number: "04", title: "Monthly Current Affairs", description: "Month-wise compilations, important events and revision.", icon: "◷" },
  { id: "bihar-current-affairs", number: "05", title: "Bihar Current Affairs", description: "State schemes, government decisions, education and regional developments.", icon: "⌖" },
  { id: "downloads", number: "06", title: "PDFs & Downloads", description: "Daily, weekly, monthly and yearly revision resources.", icon: "⇩" },
];

const topics = [
  { id: "national", title: "National Affairs" },
  { id: "international", title: "International Affairs" },
  { id: "polity", title: "Polity & Governance" },
  { id: "economy", title: "Economy" },
  { id: "banking", title: "Banking & Finance" },
  { id: "science", title: "Science & Technology" },
  { id: "environment", title: "Environment" },
  { id: "defence", title: "Defence & Security" },
  { id: "reports", title: "Reports & Indices" },
  { id: "schemes", title: "Government Schemes" },
  { id: "sports", title: "Sports" },
  { id: "bihar", title: "Bihar" },
];

const topicLabels: Record<string, string> = Object.fromEntries(topics.map((topic) => [topic.id, topic.title]));

function displayCategory(category: string | null) {
  if (!category) return "National Affairs";
  if (category === "education") return "Education & Exams";
  if (category === "general") return "National Affairs";
  return topicLabels[category] || category.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function categoryMatches(itemCategory: string | null, selected: string) {
  if (selected === "all") return true;
  if (selected === "national") return !itemCategory || ["national", "general"].includes(itemCategory);
  if (selected === "bihar") return itemCategory === "bihar";
  return itemCategory === selected;
}

function formatDate(value: string | null) {
  if (!value) return "Recently published";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently published";
  return date.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

export default function CurrentAffairsPage() {
  const [items, setItems] = useState<CurrentAffairsItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadPublishedUpdates() {
      if (!supabase) {
        setError("Current Affairs is temporarily unavailable. Please try again later.");
        setLoading(false);
        return;
      }
      const { data, error: queryError } = await supabase
        .from("current_affairs_items")
        .select("id,title,title_hi,summary,summary_hi,key_facts,exam_relevance,content,category,main_section,topic_category,source_name,source_url,original_published_at,approved_at")
        .eq("status", "published")
        .order("original_published_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (queryError) setError("We could not load the latest updates. Please refresh the page.");
      else setItems((data || []) as CurrentAffairsItem[]);
      setLoading(false);
    }
    loadPublishedUpdates();
    return () => { active = false; };
  }, []);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!categoryMatches(item.topic_category || item.category, selectedCategory)) return false;
      if (!term) return true;
      return [item.title, item.summary, item.content, item.source_name].filter(Boolean).join(" ").toLowerCase().includes(term);
    });
  }, [items, search, selectedCategory]);

  const biharItems = useMemo(() => items.filter((item) => (item.topic_category || item.category) === "bihar"), [items]);

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className={styles.back}>← Back to EduAxis India</Link>

        <header className={styles.header}>
          <div className={styles.kicker}>EduAxis India · Learning & Revision Hub</div>
          <h1>Current Affairs & General Awareness</h1>
          <p>Stay updated, understand important developments and prepare for school-level and competitive examinations with verified, exam-oriented current affairs.</p>
          <div className={styles.examTags} aria-label="Examinations covered">
            {["School Exams", "UPSC", "BPSC", "BPSC TRE", "SSC", "Banking", "Railway", "Teaching Exams", "State PSC"].map((exam) => <span key={exam}>{exam}</span>)}
          </div>
          <div className={styles.downloadActions}>
            <Link href="/current-affairs/ebooks" className={styles.inlineAction}>Browse Current Affairs eBooks & PDFs →</Link>
            <Link href="/current-affairs/my-library" className={styles.inlineAction}>My eBook Library →</Link>
          </div>
        </header>

        <section className={styles.sectionGrid} aria-label="Current affairs sections">
          {sections.map((section) => (
            section.id === "monthly" || section.id === "downloads" ? (
              <Link href="/current-affairs/ebooks" className={styles.sectionCard} key={section.id}>
                <span className={styles.sectionNumber}>{section.number}</span>
                <span className={styles.sectionIcon}>{section.icon}</span>
                <h2>{section.title}</h2>
                <p>{section.description}</p>
                <span className={styles.sectionLink}>Browse eBooks & PDFs →</span>
              </Link>
            ) : (
              <a href={`#${section.id}`} className={styles.sectionCard} key={section.id}>
                <span className={styles.sectionNumber}>{section.number}</span>
                <span className={styles.sectionIcon}>{section.icon}</span>
                <h2>{section.title}</h2>
                <p>{section.description}</p>
                <span className={styles.sectionLink}>Explore section ↓</span>
              </a>
            )
          ))}
        </section>

        <section id="analysis" className={styles.infoSection}>
          <div className={styles.sectionHeading}>
            <div><span className={styles.kicker}>Understand the news</span><h2>News Analysis & Editorials</h2></div>
          </div>
          <p>Important developments will be explored through their background, why they are in the news, key developments, significance, challenges and possible way forward. Editorial and analysis publishing will be introduced as a separate content stream.</p>
        </section>

        <section id="topic-wise" className={styles.topicSection}>
          <div className={styles.sectionHeading}>
            <div><span className={styles.kicker}>Browse by subject</span><h2>Topic-wise Current Affairs</h2><p>Choose a topic to filter the published updates currently available.</p></div>
          </div>
          <div className={styles.topicGrid}>
            {topics.map((topic) => (
              <button type="button" key={topic.id} className={styles.topicButton + (selectedCategory === topic.id ? " " + styles.topicActive : "")} onClick={() => { setSelectedCategory(selectedCategory === topic.id ? "all" : topic.id); document.getElementById("daily-updates")?.scrollIntoView({ behavior: "smooth" }); }}>
                {topic.title}<span>→</span>
              </button>
            ))}
          </div>
        </section>

        <section id="monthly" className={styles.infoSection}>
          <div className={styles.sectionHeading}><div><span className={styles.kicker}>Revise month by month</span><h2>Monthly Current Affairs</h2></div></div>
          <p>Monthly compilations, important events, monthly revision notes and practice resources will be organised here. Only reviewed and published material will be listed.</p>
          <Link href="/current-affairs/ebooks" className={styles.inlineAction}>Explore Monthly Current Affairs eBooks →</Link>
        </section>

        <section id="bihar-current-affairs" className={styles.infoSection}>
          <div className={styles.sectionHeading}><div><span className={styles.kicker}>Bihar special</span><h2>Bihar Current Affairs</h2></div></div>
          <p>Follow Bihar government decisions, state schemes, economy, education, appointments, awards and important district-level developments.</p>
          <button type="button" className={styles.inlineAction} onClick={() => { setSelectedCategory("bihar"); document.getElementById("daily-updates")?.scrollIntoView({ behavior: "smooth" }); }}>View {biharItems.length} published Bihar updates ↓</button>
        </section>

        <section id="downloads" className={styles.infoSection}>
          <div className={styles.sectionHeading}><div><span className={styles.kicker}>Study offline</span><h2>PDFs & Downloads</h2></div></div>
          <p>Daily, weekly, monthly and yearly current-affairs compilations and revision notes will be made available here as they are prepared and verified.</p>
          <div className={styles.downloadActions}><Link href="/current-affairs/ebooks" className={styles.inlineAction}>Explore Free PDFs & Premium eBooks →</Link><Link href="/current-affairs/my-library" className={styles.inlineAction}>My eBook Library →</Link></div>
        </section>

        <section id="daily-updates" className={styles.dailySection}>
          <div className={styles.toolbar}>
            <div>
              <span className={styles.kicker}>Latest verified news</span>
              <h2>{selectedCategory === "all" ? "Daily Current Affairs" : displayCategory(selectedCategory)}</h2>
              <p>{filteredItems.length} published updates</p>
            </div>
            <div className={styles.toolbarActions}>
              <button type="button" className={styles.clearFilter} onClick={() => setSelectedCategory("all")}>All updates</button>
              <input className={styles.search} type="search" placeholder="Search current affairs..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search current affairs" />
            </div>
          </div>

          {loading && <div className={styles.state}>Loading the latest published updates...</div>}
          {error && <div className={styles.error}>{error}</div>}
          {!loading && !error && filteredItems.length === 0 && (
            <div className={styles.empty}><strong>No published updates in this view yet.</strong>New items are collected from approved sources and reviewed by the EduAxis India team before publication. Please check back soon.</div>
          )}
          {!loading && !error && filteredItems.length > 0 && (
            <div className={styles.articleList}>
              {filteredItems.map((item) => {
                const summary = item.summary || item.content || "";
                return (
                  <article className={styles.article} key={item.id}>
                    <div className={styles.articleMeta}><span className={styles.tag}>{displayCategory(item.topic_category || item.category)}</span><span>{formatDate(item.original_published_at || item.approved_at)}</span></div>
                    <h3>{item.title}</h3>
                    {summary && <p className={styles.summary}>{summary}</p>}
                    {item.title_hi && <h4 className={styles.hindiTitle}>{item.title_hi}</h4>}
                    {item.summary_hi && <div className={styles.hindiSummary}><span>संक्षेप में</span><p>{item.summary_hi}</p></div>}
                    {item.key_facts && item.key_facts.length > 0 && <div className={styles.keyFacts}><strong>Key Facts</strong><ul>{item.key_facts.map((fact, index) => <li key={index}>{fact}</li>)}</ul></div>}
                    {item.exam_relevance && <div className={styles.examRelevance}><strong>Exam Relevance:</strong> {item.exam_relevance}</div>}
                    <div className={styles.articleFooter}><span className={styles.source}>Source: {item.source_name || "Official source"}</span><a className={styles.read} href={item.source_url} target="_blank" rel="noopener noreferrer">Read original update ↗</a></div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
