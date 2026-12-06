"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/admin/AdminSidebar";
import "../admin.css";
import styles from "./current-affairs.module.css";

type ItemStatus = "pending" | "published" | "rejected";

type CurrentAffairsItem = {
  id: string;
  title: string;
  title_hi: string | null;
  summary: string | null;
  summary_hi: string | null;
  source_excerpt: string | null;
  key_facts: string[] | null;
  exam_relevance: string | null;
  editorial_note: string | null;
  ai_generation_status: "not_generated" | "generated" | "manual" | "edited" | "needs_review";
  ai_model: string | null;
  ai_generated_at: string | null;
  category: string | null;
  main_section: string;
  topic_category: string | null;
  news_background: string | null;
  why_in_news: string | null;
  key_developments: string | null;
  significance: string | null;
  challenges: string | null;
  way_forward: string | null;
  source_name: string | null;
  source_url: string;
  original_published_at: string | null;
  fetched_at: string;
  status: ItemStatus;
  approved_at: string | null;
};

type EditorialDraft = {
  mainSection: string;
  topicCategory: string;
  headlineEn: string;
  headlineHi: string;
  summaryEn: string;
  summaryHi: string;
  keyFactsText: string;
  examRelevance: string;
  editorialNote: string;
  background: string;
  whyInNews: string;
  keyDevelopments: string;
  significance: string;
  challenges: string;
  wayForward: string;
  aiModel: string;
  aiGenerated: boolean;
  needsManualVerification: boolean;
  verifiedByAdmin: boolean;
};

type CurrentAffairsResource = {
  id: string; section_type: "monthly_current_affairs" | "pdfs_downloads"; resource_type: string;
  title: string; title_hi: string | null; description: string | null; description_hi: string | null;
  file_url: string | null; file_path: string | null; access_type: "free" | "paid"; price: number;
  cover_image_url: string | null; month: number | null; year: number | null; status: ItemStatus; published_at: string | null;
};

type CurrentAffairsSource = {
  id: string;
  source_name: string;
  source_url: string;
  is_active: boolean;
  last_checked_at: string | null;
  last_success_at: string | null;
  last_error: string | null;
};

type ManualArticleDraft = {
  mainSection: string;
  topicCategory: string;
  headlineEn: string;
  headlineHi: string;
  sourceName: string;
  sourceUrl: string;
  publishedDate: string;
  summaryEn: string;
  summaryHi: string;
  sourceExcerpt: string;
  keyFactsText: string;
  examRelevance: string;
  editorialNote: string;
  background: string;
  whyInNews: string;
  keyDevelopments: string;
  significance: string;
  challenges: string;
  wayForward: string;
  verifiedByAdmin: boolean;
};

function countSentences(value: string, hindi = false) {
  const punctuation = hindi ? /[.!?।]+/ : /[.!?]+/;
  return value.split(punctuation).map((part) => part.trim()).filter(Boolean).length;
}

function parseKeyFacts(value: string) {
  const lines = value
    .split(/\r?\n/)
    .map((fact) => fact.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

  // If a single paragraph was pasted, split each sentence into a separate fact.
  if (lines.length === 1) {
    const sentences = lines[0]
      .split(/(?<=[.!?।])\s+(?=\S)/u)
      .map((fact) => fact.trim())
      .filter(Boolean);
    if (sentences.length > 1) return sentences;
  }
  return lines;
}

function formatSavedKeyFacts(value: string[] | null) {
  return parseKeyFacts((value || []).join("\n")).join("\n");
}

function isSavedEditorialDraft(item: CurrentAffairsItem) {
  return ["generated", "manual", "edited", "needs_review"].includes(item.ai_generation_status);
}

function getPublicationIssues(item: CurrentAffairsItem) {
  const issues: string[] = [];
  const hindiCount = countSentences(item.summary_hi || "", true);
  const factsCount = Array.isArray(item.key_facts) ? item.key_facts.length : 0;

  if (!item.title?.trim()) issues.push("English headline is missing");
  if (!item.title_hi?.trim()) issues.push("Hindi headline is missing");
  if (hindiCount < 3) issues.push("Hindi summary needs at least 3 sentences");
  else if (hindiCount > 4) issues.push("Hindi summary must be shortened to 3–4 sentences");
  if (factsCount < 2) issues.push("Add at least 2 key facts (one per line)");
  else if (factsCount > 5) issues.push("Keep no more than 5 key facts");
  if (!item.exam_relevance?.trim()) issues.push("Exam relevance is missing");
  if (!["generated", "edited", "manual"].includes(item.ai_generation_status)) {
    issues.push("Save the editorial summary before publishing");
  }
  return issues;
}

function formatDate(value: string | null) {
  if (!value) return "Not checked yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

const MAIN_SECTIONS = [
  { id: "daily_current_affairs", label: "Daily Current Affairs" },
  { id: "news_analysis_editorials", label: "News Analysis & Editorials" },
  { id: "topic_wise_current_affairs", label: "Topic-wise Current Affairs" },
  { id: "monthly_current_affairs", label: "Monthly Current Affairs" },
  { id: "bihar_current_affairs", label: "Bihar Current Affairs" },
  { id: "pdfs_downloads", label: "PDFs & Downloads" },
];
const TOPIC_CATEGORIES = [
  { id: "national", label: "National Affairs" }, { id: "international", label: "International Affairs" },
  { id: "polity", label: "Polity & Governance" }, { id: "economy", label: "Economy" },
  { id: "banking", label: "Banking & Finance" }, { id: "science", label: "Science & Technology" },
  { id: "environment", label: "Environment" }, { id: "defence", label: "Defence & Security" },
  { id: "reports", label: "Reports & Indices" }, { id: "schemes", label: "Government Schemes" },
  { id: "sports", label: "Sports" }, { id: "bihar", label: "Bihar" },
];
function labelCategory(value: string | null) {
  return TOPIC_CATEGORIES.find((entry) => entry.id === value)?.label || value || "Uncategorised";
}
function labelSection(value: string | null) {
  return MAIN_SECTIONS.find((entry) => entry.id === value)?.label || "Daily Current Affairs";
}

function readableExcerpt(value: string | null) {
  return (value || "")
    .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
    .replace(/&ensp;|&emsp;|&thinsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/\s+/g, " ")
    .trim();
}

export default function AdminCurrentAffairsPage() {
  const router = useRouter();
  const [items, setItems] = useState<CurrentAffairsItem[]>([]);
  const [resources, setResources] = useState<CurrentAffairsResource[]>([]);
  const [resourceDraft, setResourceDraft] = useState({ sectionType: "monthly_current_affairs" as "monthly_current_affairs" | "pdfs_downloads", resourceType: "monthly_compilation", accessType: "free" as "free" | "paid", price: "0", title: "", titleHi: "", description: "", descriptionHi: "", fileUrl: "", coverImageUrl: "", sampleFileUrl: "", examCategories: "", month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) });
  const [savingResource, setSavingResource] = useState(false);
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [resourceError, setResourceError] = useState("");
  const [sources, setSources] = useState<CurrentAffairsSource[]>([]);
  const [filter, setFilter] = useState<"all" | "drafts" | ItemStatus>("pending");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [collecting, setCollecting] = useState(false);
  const [showCollectionOptions, setShowCollectionOptions] = useState(false);
  const [collectionCategories, setCollectionCategories] = useState<string[]>(TOPIC_CATEGORIES.map((category) => category.id));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editingItemId, setEditingItemId] = useState("");
  const [draft, setDraft] = useState<EditorialDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [showManualForm, setShowManualForm] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [manualError, setManualError] = useState("");
  const [manualDraft, setManualDraft] = useState<ManualArticleDraft>({
    mainSection: "daily_current_affairs",
    topicCategory: "national",
    headlineEn: "",
    headlineHi: "",
    sourceName: "",
    sourceUrl: "",
    publishedDate: "",
    summaryEn: "",
    summaryHi: "",
    sourceExcerpt: "",
    keyFactsText: "",
    examRelevance: "",
    editorialNote: "",
    background: "", whyInNews: "", keyDevelopments: "", significance: "", challenges: "", wayForward: "",
    verifiedByAdmin: false,
  });

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    const [itemResult, sourceResult, resourceResult] = await Promise.all([
      supabase
        .from("current_affairs_items")
        .select("id,title,title_hi,summary,summary_hi,source_excerpt,key_facts,exam_relevance,editorial_note,ai_generation_status,ai_model,ai_generated_at,category,main_section,topic_category,news_background,why_in_news,key_developments,significance,challenges,way_forward,source_name,source_url,original_published_at,fetched_at,status,approved_at")
        .order("fetched_at", { ascending: false })
        .limit(150),
      supabase
        .from("current_affairs_sources")
        .select("id,source_name,source_url,is_active,last_checked_at,last_success_at,last_error")
        .order("source_name", { ascending: true }),
      supabase.from("current_affairs_resources").select("id,section_type,resource_type,title,title_hi,description,description_hi,file_url,file_path,access_type,price,cover_image_url,month,year,status,published_at").order("created_at", { ascending: false }),
    ]);

    if (itemResult.error || sourceResult.error || resourceResult.error) {
      setError("Could not load the Current Affairs queue. Check administrator permissions.");
      setLoading(false);
      return;
    }

    setItems((itemResult.data || []) as CurrentAffairsItem[]);
    setSources((sourceResult.data || []) as CurrentAffairsSource[]);
    setResources((resourceResult.data || []) as CurrentAffairsResource[]);
    setError("");
    setLoading(false);
  }, []);

  function openManualEntry() {
    setShowManualForm(true);
    setEditingItemId("");
    setDraft(null);
    setEditorError("");
    setManualError("");
    setMessage("");
    setManualDraft({
      headlineEn: "",
      headlineHi: "",
      mainSection: "daily_current_affairs",
      topicCategory: "national",
      sourceName: "",
      sourceUrl: "",
      publishedDate: "",
      summaryEn: "",
      summaryHi: "",
      sourceExcerpt: "",
      keyFactsText: "",
      examRelevance: "",
      editorialNote: "",
      background: "", whyInNews: "", keyDevelopments: "", significance: "", challenges: "", wayForward: "",
      verifiedByAdmin: false,
    });
    setTimeout(() => {
      document.getElementById("manual-current-affairs-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }


  async function translateToHindi(text: string): Promise<string> {
    const { data: sessionData, error: sessionError } = await supabase!.auth.getSession();
    const token = sessionData.session?.access_token;
    if (sessionError || !token) throw new Error("Your admin session has expired. Please sign in again.");
    const response = await fetch("/api/admin/current-affairs/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ text }),
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Hindi translation failed.");
    if (typeof result.translatedText !== "string" || !result.translatedText.trim()) throw new Error("The translation service returned an empty result.");
    return result.translatedText.trim();
  }

  async function translateManualHeadline() {
    try { setMessage("Translating English headline to Hindi..."); const value = await translateToHindi(manualDraft.headlineEn); setManualDraft((v) => ({ ...v, headlineHi: value })); setMessage("Hindi headline generated. Please review it."); }
    catch (e) { setManualError(e instanceof Error ? e.message : "Hindi translation failed."); setMessage(""); }
  }
  async function translateManualSummary() {
    try { setMessage("Translating English summary to Hindi..."); const value = await translateToHindi(manualDraft.summaryEn); setManualDraft((v) => ({ ...v, summaryHi: value })); setMessage("Hindi summary generated. Please review it."); }
    catch (e) { setManualError(e instanceof Error ? e.message : "Hindi translation failed."); setMessage(""); }
  }
  async function translateEditorHeadline() {
    if (!draft) return;
    try { setMessage("Translating English headline to Hindi..."); const value = await translateToHindi(draft.headlineEn); setDraft((v) => v ? { ...v, headlineHi: value } : v); setMessage("Hindi headline generated. Please review it."); }
    catch (e) { setEditorError(e instanceof Error ? e.message : "Hindi translation failed."); setMessage(""); }
  }
  async function translateEditorSummary() {
    if (!draft) return;
    try { setMessage("Translating English summary to Hindi..."); const value = await translateToHindi(draft.summaryEn); setDraft((v) => v ? { ...v, summaryHi: value } : v); setMessage("Hindi summary generated. Please review it."); }
    catch (e) { setEditorError(e instanceof Error ? e.message : "Hindi translation failed."); setMessage(""); }
  }

  async function saveManualArticle() {
    if (!supabase || savingManual) return;

    const facts = parseKeyFacts(manualDraft.keyFactsText);

    if (!manualDraft.headlineEn.trim() || !manualDraft.headlineHi.trim()) {
      setManualError("Please enter both English and Hindi headlines.");
      return;
    }

    if (!TOPIC_CATEGORIES.some((entry) => entry.id === manualDraft.topicCategory)) {
      setManualError("Please select a Current Affairs category.");
      return;
    }

    if (!manualDraft.sourceName.trim() || !manualDraft.sourceUrl.trim()) {
      setManualError("Please enter the source name and original source URL. This helps students verify the update.");
      return;
    }

    let parsedSourceUrl: URL;
    try {
      parsedSourceUrl = new URL(manualDraft.sourceUrl.trim());
      if (parsedSourceUrl.protocol !== "https:") throw new Error("HTTPS is required.");
    } catch {
      setManualError("Enter a valid HTTPS source URL, for example https://pib.gov.in/...");
      return;
    }

    if (!manualDraft.summaryEn.trim() || !manualDraft.summaryHi.trim()) {
      setManualError("Enter at least a short English and Hindi summary. They can be improved before publication.");
      return;
    }

    if (facts.length > 5) {
      setManualError("Add no more than five key facts. You can save three to five for publication.");
      return;
    }

    if (!manualDraft.verifiedByAdmin) {
      setManualError("Please open the original source and tick the verification confirmation before saving.");
      return;
    }

    setSavingManual(true);
    setManualError("");
    setMessage("");

    const originalDate = manualDraft.publishedDate
      ? new Date(manualDraft.publishedDate + "T12:00:00+05:30").toISOString()
      : null;

    const { data, error: insertError } = await supabase
      .from("current_affairs_items")
      .insert({
        title: manualDraft.headlineEn.trim(),
        title_hi: manualDraft.headlineHi.trim(),
        category: manualDraft.topicCategory,
        main_section: manualDraft.mainSection,
        topic_category: manualDraft.topicCategory,
        source_name: manualDraft.sourceName.trim(),
        source_url: parsedSourceUrl.toString(),
        original_published_at: originalDate,
        source_excerpt: manualDraft.sourceExcerpt.trim() || null,
        summary: manualDraft.summaryEn.trim(),
        summary_hi: manualDraft.summaryHi.trim(),
        key_facts: facts,
        exam_relevance: manualDraft.examRelevance.trim() || null,
        editorial_note: manualDraft.editorialNote.trim() || null,
        news_background: manualDraft.background.trim() || null,
        why_in_news: manualDraft.whyInNews.trim() || null,
        key_developments: manualDraft.keyDevelopments.trim() || null,
        significance: manualDraft.significance.trim() || null,
        challenges: manualDraft.challenges.trim() || null,
        way_forward: manualDraft.wayForward.trim() || null,
        ai_generation_status: "manual",
        ai_model: null,
        ai_generated_at: null,
        status: "pending",
        approved_at: null,
      })
      .select("id,title,title_hi,summary,summary_hi,source_excerpt,key_facts,exam_relevance,editorial_note,ai_generation_status,ai_model,ai_generated_at,category,main_section,topic_category,news_background,why_in_news,key_developments,significance,challenges,way_forward,source_name,source_url,original_published_at,fetched_at,status,approved_at")
      .single();

    if (insertError) {
      setManualError(
        insertError.code === "23505"
          ? "This source URL is already in the Current Affairs list. Search for the existing article and edit it instead of adding a duplicate."
          : "Could not save the manual article: " + insertError.message
      );
    } else {
      const created = data as CurrentAffairsItem;
      setItems((current) => [created, ...current]);
      setFilter("drafts");
      setShowManualForm(false);
      setManualError("");
      setMessage("Manual Current Affairs article saved successfully as Pending. It has not been published yet.");
    }

    setSavingManual(false);
  }

  useEffect(() => {
    let active = true;

    async function verifyAndLoad() {
      if (!supabase) {
        router.replace("/admin/login");
        return;
      }

      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        router.replace("/admin/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError || profile?.role !== "admin") {
        router.replace("/student/dashboard");
        return;
      }

      if (active) await loadData();
    }

    verifyAndLoad();
    return () => { active = false; };
  }, [router, loadData]);

  const counts = useMemo(() => ({
    pending: items.filter((item) => item.status === "pending").length,
    drafts: items.filter((item) => item.status === "pending" && isSavedEditorialDraft(item)).length,
    published: items.filter((item) => item.status === "published").length,
    rejected: items.filter((item) => item.status === "rejected").length,
  }), [items]);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((item) => {
      if (filter === "drafts") {
        if (item.status !== "pending" || !isSavedEditorialDraft(item)) return false;
      } else if (filter !== "all" && item.status !== filter) {
        return false;
      }
      if (sectionFilter !== "all" && (item.main_section || "daily_current_affairs") !== sectionFilter) return false;
      if (!term) return true;
      return [item.title, item.title_hi, item.summary, item.summary_hi, item.source_excerpt, item.source_name, item.category, item.topic_category, item.main_section]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [items, filter, search, sectionFilter]);

  function openEditor(item: CurrentAffairsItem) {
    setShowManualForm(false);
    setEditingItemId(item.id);
    setDraft({
      mainSection: item.main_section || "daily_current_affairs",
      topicCategory: item.topic_category || item.category || "national",
      headlineEn: item.title || "",
      headlineHi: item.title_hi || "",
      summaryEn: ["generated", "edited", "manual", "needs_review"].includes(item.ai_generation_status) ? item.summary || "" : "",
      summaryHi: ["generated", "edited", "manual", "needs_review"].includes(item.ai_generation_status) ? item.summary_hi || "" : "",
      keyFactsText: formatSavedKeyFacts(item.key_facts),
      examRelevance: item.exam_relevance || "",
      editorialNote: item.editorial_note || "",
      background: item.news_background || "",
      whyInNews: item.why_in_news || "",
      keyDevelopments: item.key_developments || "",
      significance: item.significance || "",
      challenges: item.challenges || "",
      wayForward: item.way_forward || "",
      aiModel: item.ai_model || "",
      aiGenerated: ["generated", "edited", "needs_review"].includes(item.ai_generation_status),
      needsManualVerification: item.ai_generation_status === "needs_review",
      verifiedByAdmin: item.ai_generation_status === "manual" || item.ai_generation_status === "edited",
    });
    setEditorError("");
    setMessage("");
    document.getElementById("current-affairs-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function generateSummary() {
    if (!supabase || !editingItemId || generating) return;

    setGenerating(true);
    setEditorError("");
    setMessage("");

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (sessionError || !token) throw new Error("Your admin session has expired. Please sign in again.");

      const response = await fetch("/api/admin/current-affairs/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ id: editingItemId }),
        cache: "no-store",
      });

      const result = await response.json();
      if (!response.ok) {
        if (result.code === "AI_KEY_MISSING") {
          throw new Error("AI is not connected yet. Add OPENAI_API_KEY to the Vercel Production environment. You can still write and save the summary manually.");
        }
        throw new Error(result.error || "Could not generate the summary.");
      }

      const generated = result.draft;
      setDraft((current) => current ? {
        ...current,
        headlineEn: generated.headline_en,
        headlineHi: generated.headline_hi,
        summaryEn: generated.summary_en,
        summaryHi: generated.summary_hi,
        keyFactsText: (generated.key_facts || []).join("\n"),
        examRelevance: generated.exam_relevance,
        editorialNote: generated.editorial_note,
        aiModel: result.model || "",
        aiGenerated: true,
        needsManualVerification: !!generated.needs_manual_verification || !generated.suitable_for_publication,
        verifiedByAdmin: false,
      } : current);
      setMessage(
        generated.needs_manual_verification || !generated.suitable_for_publication
          ? "AI created a draft but flagged this source for manual verification. Check the original before saving for publication."
          : "AI draft generated. Review every fact and edit it before saving."
      );
    } catch (generationError) {
      setEditorError(generationError instanceof Error ? generationError.message : "Could not generate the summary.");
    } finally {
      setGenerating(false);
    }
  }

  async function saveEditorialDraft() {
    if (!supabase || !editingItemId || !draft || savingDraft) return;

    const facts = parseKeyFacts(draft.keyFactsText);
    const hindiSentences = countSentences(draft.summaryHi, true);

    if (!draft.headlineEn.trim() || !draft.headlineHi.trim()) {
      setEditorError("Enter both English and Hindi headlines.");
      return;
    }
    if (!draft.summaryEn.trim() || !draft.summaryHi.trim()) {
      setEditorError("Enter both English and Hindi summaries before saving this draft.");
      return;
    }
    if (hindiSentences > 8) {
      setEditorError("Please keep the Hindi draft to eight sentences or fewer.");
      return;
    }
    if (facts.length > 5) {
      setEditorError("Add no more than five key facts. At least two separate facts are needed before publication.");
      return;
    }
    if (!draft.verifiedByAdmin) {
      setEditorError("Open the original source, verify the headline, dates, figures and summary, then tick the verification confirmation before saving.");
      return;
    }

    setSavingDraft(true);
    setEditorError("");
    setError("");

    const generationStatus = draft.aiGenerated
      ? (draft.verifiedByAdmin ? "edited" : "generated")
      : "manual";

    const { data, error: saveError } = await supabase
      .from("current_affairs_items")
      .update({
        title: draft.headlineEn.trim(),
        title_hi: draft.headlineHi.trim(),
        main_section: draft.mainSection,
        topic_category: draft.topicCategory,
        category: draft.topicCategory,
        summary: draft.summaryEn.trim(),
        summary_hi: draft.summaryHi.trim(),
        key_facts: facts,
        exam_relevance: draft.examRelevance.trim(),
        editorial_note: draft.editorialNote.trim() || null,
        news_background: draft.background.trim() || null,
        why_in_news: draft.whyInNews.trim() || null,
        key_developments: draft.keyDevelopments.trim() || null,
        significance: draft.significance.trim() || null,
        challenges: draft.challenges.trim() || null,
        way_forward: draft.wayForward.trim() || null,
        ai_generation_status: generationStatus,
        ai_model: draft.aiGenerated ? draft.aiModel || null : null,
        ai_generated_at: draft.aiGenerated ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editingItemId)
      .select("id,title,title_hi,summary,summary_hi,source_excerpt,key_facts,exam_relevance,editorial_note,ai_generation_status,ai_model,ai_generated_at,category,main_section,topic_category,news_background,why_in_news,key_developments,significance,challenges,way_forward,source_name,source_url,original_published_at,fetched_at,status,approved_at")
      .single();

    if (saveError) {
      setEditorError("Could not save the editorial draft: " + saveError.message);
    } else {
      const updated = data as CurrentAffairsItem;
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setShowManualForm(false);
      setEditingItemId("");
      setDraft(null);
      setEditorError("");
      setFilter("drafts");
      const remainingIssues = getPublicationIssues(updated);
      setMessage(
        remainingIssues.length === 0
          ? "Draft saved successfully. It is listed under Drafts and ready to publish. Nothing has been published yet."
          : "Draft saved successfully under Drafts. " + remainingIssues.length + " item(s) still need attention: " + remainingIssues.join(" · ")
      );
    }

    setSavingDraft(false);
  }

  async function changeItemStatus(item: CurrentAffairsItem, status: ItemStatus) {
    if (!supabase || busy) return;

    if (status === "published") {
      const issues = getPublicationIssues(item);
      if (issues.length > 0) {
        openEditor(item);
        setShowManualForm(false);
        setMessage("Not published yet. The editor is open. Please fix: " + issues.join(" · ") + ". Save the draft, then click Publish now.");
        return;
      }
    }

    const action = status === "published" ? "publish" : status === "rejected" ? "reject" : "return to pending";
    if (!window.confirm("Are you sure you want to " + action + " this update?")) return;

    setBusy(item.id);
    setMessage("");
    setError("");

    const now = new Date().toISOString();
    const { data, error: updateError } = await supabase
      .from("current_affairs_items")
      .update({
        status,
        approved_at: status === "published" ? now : null,
        updated_at: now,
      })
      .eq("id", item.id)
      .select("id,title,title_hi,summary,summary_hi,source_excerpt,key_facts,exam_relevance,editorial_note,ai_generation_status,ai_model,ai_generated_at,category,main_section,topic_category,news_background,why_in_news,key_developments,significance,challenges,way_forward,source_name,source_url,original_published_at,fetched_at,status,approved_at")
      .single();

    if (updateError) {
      setError("Could not update this item: " + updateError.message);
    } else {
      setItems((current) => current.map((entry) => entry.id === item.id ? data as CurrentAffairsItem : entry));
      if (status === "published") setFilter("published");
      if (status === "rejected") setFilter("rejected");
      setMessage(status === "published" ? "Published successfully. The article is now visible on the public Current Affairs page." : status === "rejected" ? "Update rejected and hidden from the public page." : "Update returned to the review queue.");
    }

    setBusy("");
  }
  async function saveResource() {
    if (!supabase || savingResource) return;
    setResourceError("");

    if (!resourceDraft.title.trim()) {
      setResourceError("Please enter a resource title.");
      return;
    }
    if (!resourceFile && !resourceDraft.fileUrl.trim()) {
      setResourceError("Please select a PDF file from your computer or provide an existing HTTPS PDF link.");
      return;
    }
    if (resourceDraft.accessType === "paid" && !resourceFile) {
      setResourceError("Premium eBooks must be uploaded directly to private EduAxis storage. External PDF links cannot be used for paid downloads.");
      return;
    }
    if (resourceFile && (resourceFile.type !== "application/pdf" && !resourceFile.name.toLowerCase().endsWith(".pdf"))) {
      setResourceError("Only PDF files are allowed.");
      return;
    }
    if (resourceFile && resourceFile.size > 20 * 1024 * 1024) {
      setResourceError("The PDF must be 20 MB or smaller.");
      return;
    }

    let externalUrl = "";
    if (!resourceFile) {
      try {
        const parsed = new URL(resourceDraft.fileUrl.trim());
        if (parsed.protocol !== "https:") throw new Error("HTTPS required");
        externalUrl = parsed.toString();
      } catch {
        setResourceError("Enter a valid HTTPS PDF URL.");
        return;
      }
    }

    setSavingResource(true);
    let uploadedPath = "";
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Your admin session has expired. Please sign in again.");

      let finalFileUrl: string | null = externalUrl || null;
      const isPaid = resourceDraft.accessType === "paid";
      const storageBucket = isPaid ? "current-affairs-ebooks" : "current-affairs-pdfs";
      if (isPaid && (!Number.isFinite(Number(resourceDraft.price)) || Number(resourceDraft.price) <= 0)) throw new Error("Enter a valid premium eBook price.");
      if (resourceDraft.coverImageUrl.trim()) {
        const cover = new URL(resourceDraft.coverImageUrl.trim());
        if (cover.protocol !== "https:") throw new Error("Cover image must use HTTPS.");
      }
      if (resourceDraft.sampleFileUrl.trim()) {
        const sample = new URL(resourceDraft.sampleFileUrl.trim());
        if (sample.protocol !== "https:") throw new Error("Sample PDF link must use HTTPS.");
      }
      if (resourceFile) {
        const safeName = resourceFile.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
        uploadedPath = `current-affairs/${auth.user.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from(storageBucket)
          .upload(uploadedPath, resourceFile, { contentType: "application/pdf", upsert: false });
        if (uploadError) throw uploadError;
        finalFileUrl = isPaid ? null : supabase.storage.from(storageBucket).getPublicUrl(uploadedPath).data.publicUrl;
      }

      const isMonthly = resourceDraft.sectionType === "monthly_current_affairs";
      const { data, error: insertError } = await supabase.from("current_affairs_resources").insert({
        section_type: resourceDraft.sectionType,
        resource_type: isMonthly ? "monthly_compilation" : resourceDraft.resourceType,
        title: resourceDraft.title.trim(),
        title_hi: resourceDraft.titleHi.trim() || null,
        description: resourceDraft.description.trim() || null,
        description_hi: resourceDraft.descriptionHi.trim() || null,
        file_url: finalFileUrl,
        file_path: resourceFile ? uploadedPath : null,
        access_type: resourceDraft.accessType,
        price: isPaid ? Number(resourceDraft.price) : 0,
        cover_image_url: resourceDraft.coverImageUrl.trim() || null,
        sample_file_url: resourceDraft.sampleFileUrl.trim() || null,
        exam_categories: resourceDraft.examCategories.split(",").map((value) => value.trim()).filter(Boolean),
        month: isMonthly ? Number(resourceDraft.month) : null,
        year: isMonthly ? Number(resourceDraft.year) : null,
        created_by: auth.user.id,
        status: "pending",
      }).select("id,section_type,resource_type,title,title_hi,description,description_hi,file_url,file_path,access_type,price,cover_image_url,month,year,status,published_at").single();

      if (insertError) throw insertError;
      setResources((current) => [data as CurrentAffairsResource, ...current]);
      setResourceDraft({ sectionType: "monthly_current_affairs", resourceType: "monthly_compilation", accessType: "free", price: "0", title: "", titleHi: "", description: "", descriptionHi: "", fileUrl: "", coverImageUrl: "", sampleFileUrl: "", examCategories: "", month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) });
      setResourceFile(null);
      const fileInput = document.getElementById("current-affairs-pdf") as HTMLInputElement | null;
      if (fileInput) fileInput.value = "";
      setMessage("PDF uploaded and resource saved as Pending. It will appear publicly only after approval.");
    } catch (saveError) {
      if (uploadedPath) await supabase.storage.from(resourceDraft.accessType === "paid" ? "current-affairs-ebooks" : "current-affairs-pdfs").remove([uploadedPath]);
      setResourceError("Could not save resource: " + (saveError instanceof Error ? saveError.message : "Please try again."));
    } finally {
      setSavingResource(false);
    }
  }

  async function changeResourceStatus(resource: CurrentAffairsResource, status: ItemStatus) {
    if (!supabase || busy) return;
    if (!window.confirm("Are you sure you want to " + (status === "published" ? "publish" : status === "rejected" ? "reject" : "return to pending") + " this resource?")) return;
    setBusy(resource.id);
    const { data, error: updateError } = await supabase.from("current_affairs_resources").update({
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq("id", resource.id).select("id,section_type,resource_type,title,title_hi,description,description_hi,file_url,file_path,access_type,price,cover_image_url,month,year,status,published_at").single();
    if (updateError) setError("Could not update resource: " + updateError.message);
    else {
      setResources((current) => current.map((entry) => entry.id === resource.id ? data as CurrentAffairsResource : entry));
      setMessage(status === "published" ? "Resource published successfully." : status === "rejected" ? "Resource rejected." : "Resource returned to pending.");
    }
    setBusy("");
  }

  async function toggleSource(source: CurrentAffairsSource) {
    if (!supabase || busy) return;

    setBusy(source.id);
    setMessage("");
    setError("");

    const { data, error: updateError } = await supabase
      .from("current_affairs_sources")
      .update({ is_active: !source.is_active, updated_at: new Date().toISOString() })
      .eq("id", source.id)
      .select("id,source_name,source_url,is_active,last_checked_at,last_success_at,last_error")
      .single();

    if (updateError) {
      setError("Could not update source: " + updateError.message);
    } else {
      setSources((current) => current.map((entry) => entry.id === source.id ? data as CurrentAffairsSource : entry));
      setMessage(source.source_name + (data.is_active ? " is now active." : " has been paused."));
    }

    setBusy("");
  }

  function toggleCollectionCategory(category: string, checked: boolean) {
    setCollectionCategories((current) => {
      if (checked) return current.includes(category) ? current : [...current, category];
      return current.filter((value) => value !== category);
    });
  }

  async function runCollection() {
    if (!supabase || collecting) return;
    if (collectionCategories.length === 0) {
      setError("Select at least one Current Affairs category before collecting.");
      return;
    }

    setCollecting(true);
    setMessage("");
    setError("");

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) {
        throw new Error("Your admin session has expired. Please sign in again.");
      }

      const response = await fetch("/api/admin/current-affairs/collect", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ categories: collectionCategories }),
        cache: "no-store",
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Collection could not be started.");

      const failed = (result.results || []).filter((entry: { success: boolean }) => !entry.success).length;
      const selectedNames = collectionCategories.map((category) => labelCategory(category)).join(", ");
      setMessage(
        "Collection finished for " + selectedNames + ": " +
        result.checked + " active sources checked, " +
        result.inserted + " matching updates added to the review queue" +
        (failed ? ", " + failed + " source(s) need attention." : ".")
      );

      await loadData();
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Could not run collection.");
    } finally {
      setCollecting(false);
    }
  }

  return (
    <div className="admin-shell">
      <AdminSidebar />
      <section className="admin-main">
        <main className={styles.main}>
          <header className={styles.header}>
            <div>
              <div className={styles.kicker}>CONTENT MANAGEMENT / CURRENT AFFAIRS</div>
              <h1>Current Affairs Management</h1>
              <p>Collect updates from approved sources, review the headlines and publish only verified items.</p>
            </div>
            <div className={styles.headerActions}>
              <button className={styles.secondaryButton} onClick={openManualEntry}>
                + Add article manually
              </button>
              <div className={styles.collectionControls}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setShowCollectionOptions((open) => !open)}
                  aria-expanded={showCollectionOptions}
                >
                  Topics ({collectionCategories.length}/12) ▾
                </button>
                <button className={styles.primaryButton} onClick={runCollection} disabled={collecting || collectionCategories.length === 0}>
                  {collecting ? "Collecting updates..." : "↻ Run collection now"}
                </button>
                {showCollectionOptions && (
                  <div className={styles.collectionOptions} role="group" aria-label="Select collection categories">
                    <div className={styles.collectionOptionsHeader}>
                      <strong>Choose categories to collect</strong>
                      <button type="button" className={styles.collectionClose} onClick={() => setShowCollectionOptions(false)}>×</button>
                    </div>
                    <p>All active sources are checked. Only updates classified into selected categories are added to the queue.</p>
                    {TOPIC_CATEGORIES.map((category) => (
                      <label className={styles.collectionOption} key={category.id}>
                        <input
                          type="checkbox"
                          checked={collectionCategories.includes(category.id)}
                          onChange={(event) => toggleCollectionCategory(category.id, event.target.checked)}
                        />
                        <span>{category.label}</span>
                      </label>
                    ))}
                    <div className={styles.collectionOptionActions}>
                      <button type="button" onClick={() => setCollectionCategories(TOPIC_CATEGORIES.map((category) => category.id))}>Select all</button>
                      <button type="button" onClick={() => setCollectionCategories([])}>Clear</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {message && <div className={styles.notice}>{message}</div>}
          {error && <div className={styles.error}>{error}</div>}

          <div className={styles.stats}>
            <div><strong>{counts.pending}</strong><span>Pending review</span></div>
            <div><strong>{counts.published}</strong><span>Published</span></div>
            <div><strong>{counts.rejected}</strong><span>Rejected</span></div>
            <div><strong>{sources.filter((source) => source.is_active).length}/{sources.length}</strong><span>Active sources</span></div>
          </div>

          {showManualForm && (
            <section className={styles.editorPanel} id="manual-current-affairs-form">
              <div className={styles.panelHeader}>
                <div>
                  <div className={styles.kicker}>MANUAL PUBLISHING DESK</div>
                  <h2>Add Current Affairs Article Manually</h2>
                  <p>No AI credits are needed. Enter your own headline, bilingual summary, key facts and original source.</p>
                </div>
                <button className={styles.secondaryButton} onClick={() => { setShowManualForm(false); setManualError(""); }}>
                  Close form
                </button>
              </div>

              {manualError && <div className={styles.error}>{manualError}</div>}

              <div className={styles.editorGrid}>
                <label className={styles.editorField}>
                  <span>Headline (English) *</span>
                  <input value={manualDraft.headlineEn} onChange={(event) => setManualDraft({ ...manualDraft, headlineEn: event.target.value })} placeholder="Enter a clear news headline" />
                  <button type="button" className={styles.secondaryButton} onClick={translateManualHeadline} disabled={!manualDraft.headlineEn.trim()}>Translate headline to Hindi</button>
                </label>
                <label className={styles.editorField}>
                  <span>Headline (Hindi) *</span>
                  <input value={manualDraft.headlineHi} onChange={(event) => setManualDraft({ ...manualDraft, headlineHi: event.target.value })} placeholder="समाचार का शीर्षक लिखें" />
                </label>
                <label className={styles.editorField}>
                  <span>Main section *</span>
                  <select value={manualDraft.mainSection} onChange={(event) => setManualDraft({ ...manualDraft, mainSection: event.target.value })}>
                    {MAIN_SECTIONS.filter((section) => !["monthly_current_affairs", "pdfs_downloads"].includes(section.id)).map((section) => <option key={section.id} value={section.id}>{section.label}</option>)}
                  </select>
                </label>
                <label className={styles.editorField}>
                  <span>Topic / subcategory *</span>
                  <select value={manualDraft.topicCategory} onChange={(event) => setManualDraft({ ...manualDraft, topicCategory: event.target.value })}>
                    {TOPIC_CATEGORIES.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
                  </select>
                </label>
                {manualDraft.mainSection === "news_analysis_editorials" && <>
                  <label className={styles.editorField}><span>Background</span><textarea rows={3} value={manualDraft.background} onChange={(event) => setManualDraft({ ...manualDraft, background: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Why in the News?</span><textarea rows={3} value={manualDraft.whyInNews} onChange={(event) => setManualDraft({ ...manualDraft, whyInNews: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Key Developments</span><textarea rows={3} value={manualDraft.keyDevelopments} onChange={(event) => setManualDraft({ ...manualDraft, keyDevelopments: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Significance</span><textarea rows={3} value={manualDraft.significance} onChange={(event) => setManualDraft({ ...manualDraft, significance: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Challenges</span><textarea rows={3} value={manualDraft.challenges} onChange={(event) => setManualDraft({ ...manualDraft, challenges: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Way Forward</span><textarea rows={3} value={manualDraft.wayForward} onChange={(event) => setManualDraft({ ...manualDraft, wayForward: event.target.value })} /></label>
                </>}
                <label className={styles.editorField}>
                  <span>Original publication date</span>
                  <input type="date" value={manualDraft.publishedDate} onChange={(event) => setManualDraft({ ...manualDraft, publishedDate: event.target.value })} />
                </label>
                <label className={styles.editorField}>
                  <span>Source name *</span>
                  <input value={manualDraft.sourceName} onChange={(event) => setManualDraft({ ...manualDraft, sourceName: event.target.value })} placeholder="e.g. PIB, RBI, Bihar Government" />
                </label>
                <label className={styles.editorField}>
                  <span>Original source URL (HTTPS) *</span>
                  <input type="url" value={manualDraft.sourceUrl} onChange={(event) => setManualDraft({ ...manualDraft, sourceUrl: event.target.value })} placeholder="https://..." />
                </label>
                <label className={styles.editorField}>
                  <span>Short summary (English) *</span>
                  <textarea rows={5} value={manualDraft.summaryEn} onChange={(event) => setManualDraft({ ...manualDraft, summaryEn: event.target.value })} placeholder="Write an English summary of any suitable length." />
                  <small>{manualDraft.summaryEn.trim() ? manualDraft.summaryEn.trim().split(/\s+/).filter(Boolean).length : 0} words · {countSentences(manualDraft.summaryEn)} sentences</small>
                  <button type="button" className={styles.secondaryButton} onClick={translateManualSummary} disabled={!manualDraft.summaryEn.trim()}>Translate summary to Hindi</button>
                </label>
                <label className={styles.editorField}>
                  <span>संक्षिप्त सारांश (हिंदी) *</span>
                  <textarea rows={5} value={manualDraft.summaryHi} onChange={(event) => setManualDraft({ ...manualDraft, summaryHi: event.target.value })} placeholder="4–5 वाक्यों में हिंदी सारांश लिखें।" />
                  <small>{countSentences(manualDraft.summaryHi, true)} वाक्य</small>
                </label>
                <label className={styles.editorField}>
                  <span>Key facts (2–5, one per line)</span>
                  <textarea rows={4} value={manualDraft.keyFactsText} onChange={(event) => setManualDraft({ ...manualDraft, keyFactsText: event.target.value })} placeholder={"Ministry: ...\nDate: ...\nAmount / figure: ..."} />
                </label>
                <label className={styles.editorField}>
                  <span>Exam relevance</span>
                  <textarea rows={4} value={manualDraft.examRelevance} onChange={(event) => setManualDraft({ ...manualDraft, examRelevance: event.target.value })} placeholder="e.g. UPSC GS-II, BPSC General Studies, BPSC TRE..." />
                </label>
                <label className={styles.editorField + " " + styles.fullWidth}>
                  <span>Original source text / notes (optional, for your records)</span>
                  <textarea rows={4} value={manualDraft.sourceExcerpt} onChange={(event) => setManualDraft({ ...manualDraft, sourceExcerpt: event.target.value })} placeholder="Paste source notes or a short factual extract. This is not displayed as the public summary." />
                </label>
                <label className={styles.editorField + " " + styles.fullWidth}>
                  <span>Editorial note (optional)</span>
                  <textarea rows={2} value={manualDraft.editorialNote} onChange={(event) => setManualDraft({ ...manualDraft, editorialNote: event.target.value })} placeholder="Internal note for the EduAxis editorial team" />
                </label>
              </div>

              <label className={styles.verifyCheck}>
                <input
                  type="checkbox"
                  checked={manualDraft.verifiedByAdmin}
                  onChange={(event) => setManualDraft({ ...manualDraft, verifiedByAdmin: event.target.checked })}
                />
                <span>I have checked the original source and verified the headline, dates, figures, English and Hindi summaries and key facts.</span>
              </label>

              <div className={styles.editorActions}>
                <button className={styles.publishButton} onClick={saveManualArticle} disabled={savingManual}>
                  {savingManual ? "Saving article..." : "Save as pending article"}
                </button>
                <span className={styles.editorHint}>This creates a Pending article. It will not appear publicly until you publish it.</span>
              </div>
            </section>
          )}

          {editingItemId && draft && (
            <section className={styles.editorPanel} id="current-affairs-editor">
              <div className={styles.panelHeader}>
                <div>
                  <div className={styles.kicker}>EDITORIAL DESK</div>
                  <h2>Prepare Current Affairs Article</h2>
                  <p>Generate a short draft, check it against the original source, edit it and save before publishing.</p>
                </div>
                <button className={styles.secondaryButton} onClick={() => { setEditingItemId(""); setDraft(null); setEditorError(""); }}>
                  Close editor
                </button>
              </div>

              {editorError && <div className={styles.error}>{editorError}</div>}

              <div className={styles.editorToolbar}>
                <button className={styles.primaryButton} onClick={generateSummary} disabled={generating || savingDraft}>
                  {generating ? "Generating bilingual draft..." : "✦ Generate AI summary"}
                </button>
                <span className={styles.editorHint}>
                  English summary: any length · Hindi summary: 3–4 sentences · 2–5 key facts
                </span>
              </div>

              <div className={styles.publishGuidance}>
                <strong>Publishing checklist</strong>
                <span>English summary has no sentence or word-count limit. Keep the Hindi summary concise, add 2–5 key facts, exam relevance, and verify the source.</span>
                <small>You can save an incomplete draft and complete it later.</small>
              </div>

              <div className={styles.editorGrid}>
                <label className={styles.editorField}>
                  <span>Headline (English)</span>
                  <input value={draft.headlineEn} onChange={(event) => setDraft({ ...draft, headlineEn: event.target.value })} />
                  <button type="button" className={styles.secondaryButton} onClick={translateEditorHeadline} disabled={!draft.headlineEn.trim()}>Translate headline to Hindi</button>
                </label>
                <label className={styles.editorField}>
                  <span>Headline (Hindi)</span>
                  <input value={draft.headlineHi} onChange={(event) => setDraft({ ...draft, headlineHi: event.target.value })} />
                </label>
                <label className={styles.editorField}>
                  <span>Main section</span>
                  <select value={draft.mainSection} onChange={(event) => setDraft({ ...draft, mainSection: event.target.value })}>
                    {MAIN_SECTIONS.map((section) => <option key={section.id} value={section.id}>{section.label}</option>)}
                  </select>
                </label>
                <label className={styles.editorField}>
                  <span>Topic / subcategory</span>
                  <select value={draft.topicCategory} onChange={(event) => setDraft({ ...draft, topicCategory: event.target.value })}>
                    {TOPIC_CATEGORIES.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
                  </select>
                </label>
                {draft.mainSection === "news_analysis_editorials" && <>
                  <label className={styles.editorField}><span>Background</span><textarea rows={3} value={draft.background} onChange={(event) => setDraft({ ...draft, background: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Why in the News?</span><textarea rows={3} value={draft.whyInNews} onChange={(event) => setDraft({ ...draft, whyInNews: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Key Developments</span><textarea rows={3} value={draft.keyDevelopments} onChange={(event) => setDraft({ ...draft, keyDevelopments: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Significance</span><textarea rows={3} value={draft.significance} onChange={(event) => setDraft({ ...draft, significance: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Challenges</span><textarea rows={3} value={draft.challenges} onChange={(event) => setDraft({ ...draft, challenges: event.target.value })} /></label>
                  <label className={styles.editorField}><span>Way Forward</span><textarea rows={3} value={draft.wayForward} onChange={(event) => setDraft({ ...draft, wayForward: event.target.value })} /></label>
                </>}
                <label className={styles.editorField}>
                  <span>Short summary (English)</span>
                  <textarea rows={5} value={draft.summaryEn} onChange={(event) => setDraft({ ...draft, summaryEn: event.target.value })} placeholder="Write an English summary of any suitable length." />
                  <small>{draft.summaryEn.trim() ? draft.summaryEn.trim().split(/\s+/).filter(Boolean).length : 0} words · {countSentences(draft.summaryEn)} sentences</small>
                  <button type="button" className={styles.secondaryButton} onClick={translateEditorSummary} disabled={!draft.summaryEn.trim()}>Translate summary to Hindi</button>
                </label>
                <label className={styles.editorField}>
                  <span>संक्षिप्त सारांश (हिंदी)</span>
                  <textarea rows={5} value={draft.summaryHi} onChange={(event) => setDraft({ ...draft, summaryHi: event.target.value })} placeholder="3–4 वाक्यों में संक्षिप्त सारांश लिखें।" />
                  <small>{countSentences(draft.summaryHi, true)} वाक्य</small>
                </label>
                <label className={styles.editorField}>
                  <span>Key facts (2–5, one per line)</span>
                  <textarea rows={5} value={draft.keyFactsText} onChange={(event) => setDraft({ ...draft, keyFactsText: event.target.value })} placeholder={"Initiative: ...\nMinistry: ...\nDate: ..."} />
                  <small>{parseKeyFacts(draft.keyFactsText).length} facts detected · a pasted paragraph is split into separate sentences</small>
                </label>
                <label className={styles.editorField}>
                  <span>Exam relevance</span>
                  <textarea rows={3} value={draft.examRelevance} onChange={(event) => setDraft({ ...draft, examRelevance: event.target.value })} placeholder="e.g. UPSC GS-II, BPSC General Studies, UGC NET Paper I..." />
                </label>
              </div>

              {draft.editorialNote && (
                <div className={draft.needsManualVerification ? styles.editorWarning : styles.editorHintBox}>
                  <strong>{draft.needsManualVerification ? "Manual verification required" : "Editorial note"}</strong>
                  <p>{draft.editorialNote}</p>
                </div>
              )}

              {draft.aiGenerated && (
                <div className={styles.modelNote}>AI draft generated using {draft.aiModel || "configured model"}. AI output can contain errors; verify the source before publishing.</div>
              )}

              <label className={styles.verifyCheck}>
                <input
                  type="checkbox"
                  checked={draft.verifiedByAdmin}
                  onChange={(event) => setDraft({ ...draft, verifiedByAdmin: event.target.checked })}
                />
                <span>I have checked the original source and verified the headline, dates, figures, summary and key facts.</span>
              </label>

              <div className={styles.actions}>
                <button className={styles.publishButton} onClick={saveEditorialDraft} disabled={savingDraft || generating}>
                  {savingDraft ? "Saving..." : "Save editorial draft"}
                </button>
                <button className={styles.secondaryButton} onClick={() => { setEditingItemId(""); setDraft(null); setEditorError(""); }}>
                  Cancel
                </button>
              </div>
            </section>
          )}

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Collected updates</h2>
                <p>Newly fetched items remain pending until an administrator publishes them.</p>
              </div>
              <button className={styles.secondaryButton} onClick={loadData} disabled={loading || !!busy}>Refresh</button>
            </div>

            <div className={styles.filters}>
              <div className={styles.tabs}>
                {(["pending", "drafts", "published", "rejected", "all"] as const).map((status) => (
                  <button
                    key={status}
                    className={filter === status ? styles.tabActive : styles.tab}
                    onClick={() => setFilter(status)}
                  >
                    {status === "drafts" ? "Drafts" : status === "all" ? "All" : status[0].toUpperCase() + status.slice(1)}
                    {status !== "all" ? " (" + counts[status] + ")" : ""}
                  </button>
                ))}
              </div>
              <select className={styles.search} value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)} aria-label="Filter by Current Affairs section">
                <option value="all">All six sections</option>
                {MAIN_SECTIONS.map((section) => <option key={section.id} value={section.id}>{section.label}</option>)}
              </select>
              <input
                className={styles.search}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title or source..."
                type="search"
              />
            </div>

            {loading ? (
              <div className={styles.empty}>Loading Current Affairs records...</div>
            ) : visibleItems.length === 0 ? (
              <div className={styles.empty}>No records match this view. Run collection or change the filter.</div>
            ) : (
              <div className={styles.itemList}>
                {visibleItems.map((item) => (
                  <article className={styles.item} key={item.id}>
                    <div className={styles.itemTop}>
                      <span className={styles.category}>{labelSection(item.main_section)} · {labelCategory(item.topic_category || item.category)}</span>
                      <span className={styles.status + " " + styles[item.status]}>
                        {isSavedEditorialDraft(item) && item.status === "pending" ? "Draft · not published" : item.status}
                      </span>
                    </div>
                    <div className={styles.headlineRow}>
                      <h3>{item.title}</h3>
                      <span className={styles.aiStatus}>
                        {item.ai_generation_status === "needs_review"
                          ? "Needs verification"
                          : ["generated", "edited", "manual"].includes(item.ai_generation_status)
                            ? (getPublicationIssues(item).length === 0 ? "Ready to publish" : "Draft incomplete · " + getPublicationIssues(item).length + " to fix")
                            : "Not summarised"}
                      </span>
                    </div>
                    {["generated", "edited", "manual"].includes(item.ai_generation_status) && item.summary ? (
                      <p className={styles.summary}>{item.summary}</p>
                    ) : (
                      <p className={styles.summary}>
                        Original source text: {readableExcerpt(item.source_excerpt || item.summary || "No description was provided by the source.").slice(0, 220)}
                        {readableExcerpt(item.source_excerpt || item.summary || "").length > 220 ? "…" : ""}
                      </p>
                    )}
                    <div className={styles.meta}>
                      <span>{item.source_name || "Source not named"}</span>
                      <span>Fetched: {formatDate(item.fetched_at)}</span>
                      <a href={item.source_url} target="_blank" rel="noopener noreferrer">Open source ↗</a>
                    </div>
                    {item.source_excerpt && (
                      <details className={styles.sourceDetails}>
                        <summary>View original fetched text</summary>
                        <p>{readableExcerpt(item.source_excerpt || item.summary).slice(0, 6000)}</p>
                      </details>
                    )}
                    <div className={styles.actions}>
                      {item.status !== "published" && (
                        <button className={styles.secondaryButton} onClick={() => openEditor(item)} disabled={!!busy}>
                          {["generated", "edited", "manual"].includes(item.ai_generation_status) ? "Edit summary" : "Prepare short summary"}
                        </button>
                      )}
                      {item.status !== "published" && (
                        <button
                          className={styles.publishButton}
                          onClick={() => changeItemStatus(item, "published")}
                          disabled={!!busy}
                          title={getPublicationIssues(item).length ? "Open the editor to complete: " + getPublicationIssues(item).join("; ") : "Publish this verified article"}
                        >
                          {getPublicationIssues(item).length ? "Complete draft" : "Publish now"}
                        </button>
                      )}
                      {item.status !== "rejected" && (
                        <button className={styles.rejectButton} onClick={() => changeItemStatus(item, "rejected")} disabled={!!busy}>
                          Reject
                        </button>
                      )}
                      {item.status !== "pending" && (
                        <button className={styles.secondaryButton} onClick={() => changeItemStatus(item, "pending")} disabled={!!busy}>
                          Return to pending
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Monthly Compilations & PDFs / Downloads</h2>
                <p>Manage monthly current-affairs compilations and downloadable study resources. New resources stay pending until approved.</p>
              </div>
            </div>
            {resourceError && <div className={styles.error}>{resourceError}</div>}
            <div className={styles.editorGrid}>
              <label className={styles.editorField}>
                <span>Management section *</span>
                <select value={resourceDraft.sectionType} onChange={(event) => setResourceDraft({ ...resourceDraft, sectionType: event.target.value as "monthly_current_affairs" | "pdfs_downloads", resourceType: event.target.value === "monthly_current_affairs" ? "monthly_compilation" : "daily_pdf" })}>
                  <option value="monthly_current_affairs">Monthly Current Affairs</option>
                  <option value="pdfs_downloads">PDFs & Downloads</option>
                </select>
              </label>
              {resourceDraft.sectionType === "pdfs_downloads" && <label className={styles.editorField}>
                <span>PDF type *</span>
                <select value={resourceDraft.resourceType} onChange={(event) => setResourceDraft({ ...resourceDraft, resourceType: event.target.value })}>
                  <option value="daily_pdf">Daily PDF</option><option value="weekly_pdf">Weekly PDF</option><option value="monthly_pdf">Monthly PDF / eBook</option><option value="yearly_pdf">Annual Yearbook</option><option value="bihar_special">Bihar Special eBook</option><option value="exam_specific">Exam-specific eBook</option>
                </select>
              </label>}
              <label className={styles.editorField}><span>Access type *</span><select value={resourceDraft.accessType} onChange={(event) => setResourceDraft({ ...resourceDraft, accessType: event.target.value as "free" | "paid", price: event.target.value === "free" ? "0" : resourceDraft.price === "0" ? "99" : resourceDraft.price })}><option value="free">Free PDF</option><option value="paid">Premium eBook (Paid)</option></select></label>
              {resourceDraft.accessType === "paid" && <label className={styles.editorField}><span>eBook price (₹) *</span><input type="number" min="1" step="1" value={resourceDraft.price} onChange={(event) => setResourceDraft({ ...resourceDraft, price: event.target.value })} /></label>}
              <label className={styles.editorField}><span>Cover image URL (HTTPS)</span><input type="url" value={resourceDraft.coverImageUrl} onChange={(event) => setResourceDraft({ ...resourceDraft, coverImageUrl: event.target.value })} placeholder="https://..." /></label>
              <label className={styles.editorField}><span>Free sample PDF URL (HTTPS, optional)</span><input type="url" value={resourceDraft.sampleFileUrl} onChange={(event) => setResourceDraft({ ...resourceDraft, sampleFileUrl: event.target.value })} placeholder="https://..." /></label>
              <label className={styles.editorField}><span>Exam categories (comma separated)</span><input value={resourceDraft.examCategories} onChange={(event) => setResourceDraft({ ...resourceDraft, examCategories: event.target.value })} placeholder="UPSC, BPSC, SSC, Banking" /></label>
              <label className={styles.editorField}><span>Resource title (English) *</span><input value={resourceDraft.title} onChange={(event) => setResourceDraft({ ...resourceDraft, title: event.target.value })} placeholder="e.g. November 2026 Current Affairs" /></label>
              <label className={styles.editorField}><span>Resource title (Hindi)</span><input value={resourceDraft.titleHi} onChange={(event) => setResourceDraft({ ...resourceDraft, titleHi: event.target.value })} placeholder="हिंदी शीर्षक" /></label>
              {resourceDraft.sectionType === "monthly_current_affairs" && <>
                <label className={styles.editorField}><span>Month</span><select value={resourceDraft.month} onChange={(event) => setResourceDraft({ ...resourceDraft, month: event.target.value })}>{Array.from({length:12},(_,i)=><option key={i+1} value={String(i+1)}>{new Date(2000,i,1).toLocaleString("en-IN",{month:"long"})}</option>)}</select></label>
                <label className={styles.editorField}><span>Year</span><input type="number" min="2000" max="2200" value={resourceDraft.year} onChange={(event) => setResourceDraft({ ...resourceDraft, year: event.target.value })} /></label>
              </>}
              <label className={styles.editorField}><span>Description (English)</span><textarea rows={3} value={resourceDraft.description} onChange={(event) => setResourceDraft({ ...resourceDraft, description: event.target.value })} /></label>
              <label className={styles.editorField}><span>Description (Hindi)</span><textarea rows={3} value={resourceDraft.descriptionHi} onChange={(event) => setResourceDraft({ ...resourceDraft, descriptionHi: event.target.value })} /></label>
              <label className={styles.editorField + " " + styles.fullWidth}>
                <span>Upload PDF from your computer *</span>
                <input
                  id="current-affairs-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => setResourceFile(event.target.files?.[0] || null)}
                />
                <small>{resourceDraft.accessType === "paid" ? "Premium eBooks upload to private storage; only verified purchasers can download. " : "Free PDFs upload to public storage. "}Maximum file size: 20 MB.</small>
                {resourceFile && <small>Selected: {resourceFile.name} · {(resourceFile.size / (1024 * 1024)).toFixed(2)} MB</small>}
              </label>
              <details className={styles.sourceDetails}>
                <summary>Or use an existing PDF link (optional)</summary>
                <label className={styles.editorField + " " + styles.fullWidth}>
                  <span>External PDF URL (HTTPS)</span>
                  <input type="url" value={resourceDraft.fileUrl} onChange={(event) => setResourceDraft({ ...resourceDraft, fileUrl: event.target.value })} placeholder="https://..." />
                </label>
              </details>
            </div>
            <div className={styles.editorActions}>
              <button className={styles.publishButton} onClick={saveResource} disabled={savingResource}>{savingResource ? (resourceFile ? "Uploading PDF..." : "Saving resource...") : "Upload PDF & Save as Pending"}</button>
              <span className={styles.editorHint}>Check the uploaded PDF before publishing. Only published resources appear to students.</span>
            </div>
            <div className={styles.sourceList} style={{marginTop:18}}>
              {resources.map((resource) => <article className={styles.source} key={resource.id}>
                <div className={styles.sourceInfo}>
                  <strong>{resource.title} · {resource.access_type === "paid" ? "Premium eBook · ₹" + Number(resource.price).toLocaleString("en-IN") : "Free PDF"} · {resource.section_type === "monthly_current_affairs" ? "Monthly Current Affairs" : resource.resource_type.replace("_"," ").toUpperCase()}</strong>
                  {resource.access_type === "free" && resource.file_url && <a href={resource.file_url} target="_blank" rel="noopener noreferrer">Open resource ↗</a>}{resource.access_type === "paid" && <small>Private eBook · student access is purchase-controlled</small>}
                  <small>{resource.month && resource.year ? new Date(resource.year, resource.month - 1, 1).toLocaleString("en-IN",{month:"long",year:"numeric"}) + " · " : ""}Status: {resource.status}</small>
                </div>
                <div className={styles.actions}>
                  {resource.status !== "published" && <button className={styles.publishButton} onClick={() => changeResourceStatus(resource,"published")} disabled={!!busy}>Publish</button>}
                  {resource.status !== "rejected" && <button className={styles.rejectButton} onClick={() => changeResourceStatus(resource,"rejected")} disabled={!!busy}>Reject</button>}
                  {resource.status !== "pending" && <button className={styles.secondaryButton} onClick={() => changeResourceStatus(resource,"pending")} disabled={!!busy}>Return to pending</button>}
                </div>
              </article>)}
              {resources.length === 0 && <div className={styles.empty}>No monthly compilations or PDF resources have been added yet.</div>}
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Automatic news sources</h2>
                <p>Only enabled, allow-listed sources are checked by the daily collector.</p>
              </div>
              <span className={styles.schedule}>Daily · 6:00 AM IST target</span>
            </div>

            <div className={styles.sourceList}>
              {sources.map((source) => (
                <article className={styles.source} key={source.id}>
                  <div className={styles.sourceInfo}>
                    <strong>{source.source_name}</strong>
                    <a href={source.source_url} target="_blank" rel="noopener noreferrer">{source.source_url}</a>
                    <small>
                      Last checked: {formatDate(source.last_checked_at)} · Last success: {formatDate(source.last_success_at)}
                    </small>
                    {source.last_error && <small className={styles.sourceError}>Last error: {source.last_error}</small>}
                  </div>
                  <button
                    className={source.is_active ? styles.pauseButton : styles.enableButton}
                    onClick={() => toggleSource(source)}
                    disabled={!!busy}
                  >
                    {source.is_active ? "Pause" : "Enable"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        </main>
      </section>
    </div>
  );
}
