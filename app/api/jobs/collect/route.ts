
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { fetchOfficialUrl } from "@/lib/job-source-fetch";

export const runtime = "nodejs";
export const maxDuration = 60;

type JobLink = {
  title: string;
  url: string;
};

type NoticeCategory =
  | "government_job"
  | "recruitment_notice"
  | "admit_card"
  | "result_answer_key"
  | "syllabus"
  | "admission"
  | "other_update";

function cleanText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function isPdfUrl(value: string): boolean {
  return /\.pdf(?:$|[?#])/i.test(value);
}

function getTargetPages(sourceUrl: string): string[] {
  const hostname = new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, "");

  if (hostname === "bpsc.bihar.gov.in") {
    return [
      "https://bpsc.bihar.gov.in/",
      "https://bpsc.bihar.gov.in/advertisement/",
    ];
  }

  if (hostname === "bssc.bihar.gov.in") {
    return ["https://bssc.bihar.gov.in/NoticeBoard.htm"];
  }

  if (hostname === "ssc.gov.in") {
    return ["https://ssc.gov.in/home/notice-board"];
  }

  if (hostname === "upsc.gov.in") {
    return [
      "https://www.upsc.gov.in/advertisements/",
      "https://www.upsc.gov.in/vacancies-in-upsc/",
    ];
  }

  if (hostname === "ctet.nic.in") {
    return [sourceUrl, "https://ctet.nic.in/documents/"];
  }

  if (hostname === "nta.gov.in" || hostname === "nta.nic.in") {
    return [
      "https://www.nta.gov.in/notices/",
      "https://www.nta.gov.in/exams/",
      "https://www.nta.gov.in/documents/",
    ];
  }

  if (hostname === "navodaya.gov.in") {
    return ["https://navodaya.gov.in/"];
  }

  if (hostname === "rimc.edu.in") {
    return ["https://rimc.edu.in/notice.aspx", "https://rimc.edu.in/admission.aspx"];
  }

  if (hostname === "olympiads.hbcse.tifr.res.in") {
    return ["https://olympiads.hbcse.tifr.res.in/science-olympiad-2026-2027/"];
  }

  return [sourceUrl];
}

function classifyNotice(
  title: string,
  url: string,
  sourceUrl: string,
  defaultNoticeCategory?: string | null
): NoticeCategory {
  const text = `${title} ${url}`.toLowerCase();
  const hostname = new URL(sourceUrl).hostname.toLowerCase();

  if (/admit card|hall ticket|call letter|प्रवेश पत्र/i.test(text)) {
    return "admit_card";
  }

  if (/answer key|answer-key|result|merit list|score card|उत्तर कुंजी|परिणाम/i.test(text)) {
    return "result_answer_key";
  }

  if (/syllabus|exam pattern|पाठ्यक्रम/i.test(text)) {
    return "syllabus";
  }

  if (/cancellation|cancelled|canceled|corrigendum|withdrawn|postponed|deferred|extension|revised notification/i.test(text)) {
    return "recruitment_notice";
  }

  // A source registered as an admission authority stays in the admission
  // stream unless the discovered item is a result/admit-card/syllabus notice
  // already classified above. Generic "apply online" wording is not a job.
  if (defaultNoticeCategory === "admission") {
    return "admission";
  }

  if (
    /\b(vacanc(?:y|ies)|posts? of|recruitment for|recruitment to|application invited for|applications invited for|advertisement for the posts)\b/i.test(text)
  ) {
    return "government_job";
  }

  if (/\b(admission|entrance|counselling|counseling|seat allotment|prospectus|school admission|scholarship|olympiad|nmms|deled|b\.ed|b-ed|cet-bed|dcece|itic(?:at)?|aissee|jnvst|rimc|rms cet|class vi|class ix|class 6|class 9)\b/i.test(text)) {
    return "admission";
  }

  if (defaultNoticeCategory && [
    "government_job", "recruitment_notice", "admit_card",
    "result_answer_key", "syllabus", "admission", "other_update",
  ].includes(defaultNoticeCategory)) {
    return defaultNoticeCategory as NoticeCategory;
  }

  if (hostname === "ctet.nic.in" || /ctet|teacher eligibility|eligibility test|पात्रता परीक्षा/i.test(text)) {
    return "other_update";
  }

  return "other_update";
}

function findRecruitmentLinks(
  html: string,
  pageUrl: string
): JobLink[] {
  const results: JobLink[] = [];
  const seen = new Set<string>();
  const baseUrl = new URL(pageUrl);

  const keywords =
    /recruitment|notification|advertisement|vacanc|career|apply online|application|employment|job opening|job notice|public notice|latest notice|examination notice|selection|invitation of applications|admit card|answer key|result|certificate|eligibility|marksheet|admission|entrance|counselling|counseling|seat allotment|prospectus|scholarship|olympiad|nmms|deled|b\.ed|cet-bed|dcece|itic(?:at)?|aissee|jnvst|rimc|rms cet|class vi|class ix|class 6|class 9|jee|neet|cuet|ug c net|ugc net|csir net|gate|iit jam|jest|clat|ailet|cat|xat|snap|nmat|mat|atma|ipmat|niftee|nift|nid dat|nata|uceed|viteee|wbjee|maharashtra cet|kcet|nchm jee|icar|gpat|ini-cet|bhu|cret|bh u ret|भर्ती|नियुक्ति|विज्ञापन|रिक्ति|आवेदन|परीक्षा|परिणाम|प्रमाणपत्र|प्रवेश|छात्रवृत्ति/i;

  const excludeKeywords =
    /tender|quotation|procurement|purchase|supply of|auction/i;

  const anchors = html.matchAll(
    /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
  );

  for (const match of anchors) {
    const href = match[1].trim();
    const anchorTitle = cleanText(match[2]);

    const rowStart = html.lastIndexOf("<tr", match.index);
    const rowEnd = html.indexOf("</tr>", match.index);

    let rowText = "";

    if (rowStart !== -1 && rowEnd !== -1) {
      rowText = cleanText(html.slice(rowStart, rowEnd + 5));
    }

    const title = anchorTitle.length >= 5 ? anchorTitle : rowText;
    const context = `${anchorTitle} ${rowText}`;

    if (
      !href ||
      title.length < 5 ||
      title.length > 600 ||
      (!keywords.test(context) && !isPdfUrl(href)) ||
      excludeKeywords.test(context)
    ) {
      continue;
    }

    try {
      const url = new URL(href, baseUrl);

      const sourceHost = baseUrl.hostname.toLowerCase().replace(/^www\./, "");
      const targetHost = url.hostname.toLowerCase().replace(/^www\./, "");
      const isSameOfficialHost =
        targetHost === sourceHost || targetHost.endsWith("." + sourceHost);

      // Specific cross-host links published by known official portals.
      const trustedRelatedHosts: Record<string, readonly string[]> = {
        "nta.gov.in": ["nta.nic.in", "exams.nta.nic.in", "cdnbbsr.s3waas.gov.in"],
        "nta.nic.in": ["nta.gov.in", "exams.nta.nic.in", "cdnbbsr.s3waas.gov.in"],
        "bpsc.bihar.gov.in": ["onlinebpsc.bihar.gov.in"],
        "upsc.gov.in": ["upsconline.nic.in"],
        "navodaya.gov.in": ["cbseitms.rcil.gov.in", "cbseitms.nic.in"],
        "rimc.edu.in": ["nta.gov.in", "nta.nic.in", "exams.nta.nic.in"],
        "olympiads.hbcse.tifr.res.in": ["iapt.org.in", "jso.indapt.org.in"],
        "iapt.org.in": ["olympiads.hbcse.tifr.res.in", "jso.indapt.org.in"],
        "biharcetbed-brabu.in": ["d16rxdsdysn1nu.cloudfront.net"],
      };
      const isTrustedRelatedHost =
        trustedRelatedHosts[sourceHost]?.includes(targetHost) ?? false;

      if (url.protocol !== "https:" || (!isSameOfficialHost && !isTrustedRelatedHost)) {
        continue;
      }

      url.hash = "";

      if (url.href === pageUrl || seen.has(url.href)) {
        continue;
      }

      seen.add(url.href);

      results.push({
        title: title.slice(0, 600),
        url: url.href,
      });

      if (results.length >= 50) break;
    } catch {
      continue;
    }
  }

  return results;
}

async function fetchPage(url: string): Promise<string> {
  const response = await fetchOfficialUrl(url, {
    maxBytes: 2_000_000,
    timeoutMs: 8_000,
    accept: "text/html,application/xhtml+xml",
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 EduAxisIndiaJobCollector/4.1",
  });

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Website returned HTTP ${response.status}`);
  }

  const contentType = response.contentType.toLowerCase();

  if (
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    throw new Error("Source did not return an HTML webpage.");
  }

  // The shared downloader stops at 2 MB while streaming the response.
  return response.body.toString("utf8");
}

function findField(
  text: string,
  patterns: RegExp[]
): string | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (match?.[1]) {
      return match[1].replace(/\s+/g, " ").trim().slice(0, 500);
    }
  }

  return null;
}

function extractJobDetails(text: string, pdfUrl: string) {
  const normalizedText = text
    .replace(/\r/g, "\n")
    .replace(/\u0000/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const compactText = normalizedText.replace(/\s+/g, " ");
  const lines = normalizedText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 2);

  function clean(value: string | null | undefined, max = 1000): string | null {
    if (!value) return null;
    const result = value.replace(/\s+/g, " ").trim().replace(/[.;,:\s]+$/, "");
    return result ? result.slice(0, max) : null;
  }

  function firstMatch(patterns: RegExp[], source = compactText): string | null {
    for (const pattern of patterns) {
      const match = source.match(pattern);
      if (match?.[1]) return clean(match[1]);
    }
    return null;
  }

  function getSection(start: RegExp, end: RegExp, max = 1500): string | null {
    const match = start.exec(compactText);
    if (!match || match.index === undefined) return null;
    const afterStart = compactText.slice(match.index + match[0].length);
    const endMatch = end.exec(afterStart);
    return clean(afterStart.slice(0, endMatch ? endMatch.index : max), max);
  }

  function wordsToNumber(value: string): string | null {
    const input = value.toLowerCase().replace(/-/g, " ").trim();
    if (/^[\d,]+$/.test(input)) return String(Number(input.replace(/,/g, "")));

    const numbers: Record<string, number> = {
      zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
      fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
      nineteen: 19, twenty: 20, thirty: 30, forty: 40,
      fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
      hundred: 100,
    };

    let total = 0;
    let current = 0;
    for (const word of input.split(/\s+/)) {
      if (!word || word === "and") continue;
      if (!(word in numbers)) return null;
      const value = numbers[word];
      if (value === 100) current = (current || 1) * 100;
      else current += value;
    }
    total += current;
    return total > 0 ? String(total) : null;
  }

  // Handles notices such as: "Eighty vacancies for the post of ..."
  const vacancyMatch = compactText.match(
    /\b((?:\d[\d,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -]+(?:one|two|three|four|five|six|seven|eight|nine|ten))?)\s+vacancies?\s+for\s+the\s+post\s+of\s+(.{5,180}?)(?=\s+in\s+|\s+under\s+|\.|$)/i
  );

  const vacancies = vacancyMatch
    ? wordsToNumber(vacancyMatch[1])
    : firstMatch([
        /(?:total\s+)?(?:number\s+of\s+)?vacancies\s*[:\-]?\s*([\d,]+)/i,
        /([\d,]+)\s+(?:vacancies|vacant\s+posts|posts)/i,
        /(?:total\s+of)\s+([\d,]+)\s+(?:posts|vacancies)/i,
      ]);

  const jobTitle = clean(vacancyMatch?.[2], 200);
  const titleCandidates = [
    ...(jobTitle ? [jobTitle] : []),
    ...lines.filter((line) =>
      /special advertisement|assistant|officer|teacher|translator|recruitment|vacancy details/i.test(line)
    ),
  ].filter((item, index, array) => array.indexOf(item) === index).slice(0, 8);

  const payScale = getSection(/\bPAY\s+SCALE\s*:/i, /\bAGE\s*:/i, 500);
  const ageLimit = getSection(
    /\bAGE\s*:/i,
    /\bESSENTIAL\s+QUALIFICATIONS?\s*:/i,
    800
  );

  const essentialBlock = getSection(
    /\bESSENTIAL\s+QUALIFICATIONS?\s*:/i,
    /\bDUTIES\s*:/i,
    1200
  );
  const qualification = clean(
    essentialBlock?.replace(/^EDUCATIONAL\s*/i, "").replace(/\s+DESIRABLE\s+QUALIFICATIONS?[\s\S]*$/i, ""),
    800
  );

  const desirableQualification = firstMatch([
    /DESIRABLE\s+QUALIFICATIONS?\s*:\s*(.{5,500}?)(?=\s+NOTE\s+\d|\s+DUTIES\s*:|$)/i,
  ]);

  const feeBlock = getSection(
    /\bAPPLICATION\s+FEE\s*:/i,
    /\bCONCESSIONS\s*(?:AND|&)\s*RELAXATIONS\b/i,
    700
  );
  const applicationFee = feeBlock || firstMatch([
    /(?:application|examination|registration)\s+fee\s*[:\-]?\s*(.{3,350}?)(?=important\s+dates|last\s+date|how\s+to\s+apply|$)/i,
  ]);

  const applicationStartDate = firstMatch([
    /ONLINE\s+RECRUITMENT\s+APPLICATIONS\s+ARE\s+INVITED[\s\S]{0,300}?\bFROM\s+(\d{1,2}[.-]\d{1,2}[.-]\d{4})/i,
    /APPLICATIONS?\s+(?:START|BEGIN|OPEN)[\s\S]{0,100}?(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
  ]);

  const lastDate = firstMatch([
    /CLOSING\s+DATE\s+FOR\s+SUBMISSION[\s\S]{0,300}?\bON\s+(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
    /LAST\s+DATE(?:\s+FOR\s+SUBMISSION|\s+TO\s+APPLY)?\s*[:\-]?\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
  ]);

  const examinationDate = firstMatch([
    /RECRUITMENT\s+TEST[\s\S]{0,400}?\bON\s+(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
    /(?:DATE\s+OF\s+)?(?:WRITTEN\s+)?EXAMINATION\s*[:\-]?\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
    /EXAM(?:INATION)?\s+DATE\s*[:\-]?\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
  ]);

  const department = vacancyMatch
    ? firstMatch([
        /Eighty\s+vacancies\s+for\s+the\s+post\s+of\s+.{5,180}?\s+in\s+(.{5,220}?)(?=\.\s*RESERVATION\s+POSITION)/i,
        /\d+\s+vacancies\s+for\s+the\s+post\s+of\s+.{5,180}?\s+in\s+(.{5,220}?)(?=\.\s*RESERVATION\s+POSITION)/i,
      ])
    : firstMatch([
        /(?:name\s+of\s+the\s+)?department\s*[:\-]?\s*([^.;]{3,200})/i,
        /organisation\s*[:\-]?\s*([^.;]{3,200})/i,
      ]);

  const categoryWiseVacancies = firstMatch([
    /RESERVATION\s+POSITION\s*:\s*\(([^)]{5,200})\)/i,
  ]);

  const applyUrl = compactText.match(/https?:\/\/upsconline\.nic\.in\/ora\/?/i)?.[0] || null;

  return {
    job_title_candidates: titleCandidates,
    department,
    vacancies,
    category_wise_vacancies: categoryWiseVacancies,
    pay_scale: payScale,
    qualification,
    desirable_qualification: desirableQualification,
    age_limit: ageLimit,
    application_fee: applicationFee,
    application_start_date: applicationStartDate,
    last_date: lastDate,
    examination_date: examinationDate,
    apply_url: applyUrl,
    source_pdf_url: pdfUrl,
    extraction_note:
      "Automatically extracted text. All fields require admin verification against the official notification.",
    extracted_text_excerpt: normalizedText.slice(0, 12000),
    extracted_text_length: normalizedText.length,
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await mapper(items[index], index);
    }
  }
  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Collector configuration is incomplete." }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const authorization = request.headers.get("authorization") || "";
  const isCronRequest = Boolean(cronSecret && authorization === `Bearer ${cronSecret}`);

  // Cron requests use CRON_SECRET. Manual runs require a verified admin.
  if (!isCronRequest) {
    const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized. Please sign in as an administrator." }, { status: 401 });
    }
    if (!publishableKey) {
      return NextResponse.json({ error: "Supabase publishable key is not configured." }, { status: 500 });
    }

    const authClient = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: authError } = await authClient.auth.getUser(accessToken);
    if (authError || !userData.user) {
      return NextResponse.json({ error: "Your session is invalid or expired. Please sign in again." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
    if (profileError) {
      console.error("Could not verify administrator role:", profileError);
      return NextResponse.json({ error: "Could not verify administrator permissions." }, { status: 500 });
    }
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    }
  }

  const requestUrl = new URL(request.url);
  const forceAll = !isCronRequest && requestUrl.searchParams.get("force") === "1";

  const { data: allSources, error: sourceError } = await supabase
    .from("government_job_sources")
    .select("id, source_name, source_url, default_notice_category, check_interval_minutes, last_checked_at, last_error")
    .eq("is_active", true)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(100);

  if (sourceError) {
    console.error("Could not load job sources:", sourceError);
    return NextResponse.json({ error: "Could not load recruitment and examination sources." }, { status: 500 });
  }

  const nowMs = Date.now();
  const dueSources = (allSources || []).filter((source) => {
    if (forceAll || !source.last_checked_at) return true;
    const intervalMinutes = Math.max(30, Number(source.check_interval_minutes) || 1440);
    const effectiveMinutes = source.last_error ? Math.min(intervalMinutes, 60) : intervalMinutes;
    const lastChecked = new Date(source.last_checked_at).getTime();
    return !Number.isFinite(lastChecked) || nowMs - lastChecked >= effectiveMinutes * 60 * 1000;
  });

  if (dueSources.length === 0) {
    return NextResponse.json({
      success: true,
      message: "All active official sources are within their check interval.",
      sources_checked: 0,
      sources_skipped: allSources?.length || 0,
      candidate_links_found: 0,
      pdfs_processed: 0,
      pdfs_successfully_read: 0,
      results: [],
    });
  }

  const results = await mapWithConcurrency(dueSources, 24, async (source) => {
    try {
      const targetPages = getTargetPages(source.source_url);
      const allLinks = new Map<string, JobLink>();
      let pagesChecked = 0;

      const pageResults = await Promise.allSettled(
        targetPages.map(async (pageUrl) => ({ pageUrl, html: await fetchPage(pageUrl) }))
      );
      const pageErrors: string[] = [];
      for (const pageResult of pageResults) {
        if (pageResult.status !== "fulfilled") {
          pageErrors.push(pageResult.reason instanceof Error ? pageResult.reason.message : "Unknown page error");
          continue;
        }
        pagesChecked++;
        const links = findRecruitmentLinks(pageResult.value.html, pageResult.value.pageUrl);
        for (const link of links) {
          if (!allLinks.has(link.url)) allLinks.set(link.url, link);
        }
      }
      if (pagesChecked === 0) {
        throw new Error(
          "All configured pages failed to load: " +
          pageErrors.slice(0, 3).join("; ").slice(0, 850)
        );
      }

      // Inspect one notice-detail page per source for a PDF attachment. The
      // discovered page itself is retained even when its attachment is absent.
      const detailPage = Array.from(allLinks.values()).find((link) => !isPdfUrl(link.url));
      if (detailPage) {
        try {
          const detailHtml = await fetchPage(detailPage.url);
          const attachments = findRecruitmentLinks(detailHtml, detailPage.url);
          for (const attachment of attachments) {
            if (isPdfUrl(attachment.url) && !allLinks.has(attachment.url)) allLinks.set(attachment.url, attachment);
          }
        } catch (detailError) {
          console.warn("Could not inspect notice detail page:", detailPage.url, detailError);
        }
      }

      const links = Array.from(allLinks.values());
      if (links.length > 0) {
        const rows = links.map((link) => ({
          source_id: source.id,
          discovered_title: link.title,
          discovered_url: link.url,
          pdf_url: isPdfUrl(link.url) ? link.url : null,
          notice_category: classifyNotice(link.title, link.url, source.source_url, source.default_notice_category),
          status: "new",
        }));
        const { error: insertError } = await supabase
          .from("government_job_discoveries")
          .upsert(rows, { onConflict: "source_id,discovered_url", ignoreDuplicates: true });
        if (insertError) throw new Error(insertError.message);
      }

      const checkedAt = new Date().toISOString();
      const { error: updateError } = await supabase
        .from("government_job_sources")
        .update({ last_checked_at: checkedAt, last_success_at: checkedAt, last_error: null, updated_at: checkedAt })
        .eq("id", source.id);
      if (updateError) throw new Error(updateError.message);

      return { source: source.source_name, pages_checked: pagesChecked, found: links.length, pdfs_read: 0 };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      const checkedAt = new Date().toISOString();
      console.error("Job source collection failed:", source.source_name, message);
      await supabase
        .from("government_job_sources")
        .update({ last_checked_at: checkedAt, last_error: message.slice(0, 1000), updated_at: checkedAt })
        .eq("id", source.id);
      return { source: source.source_name, pages_checked: 0, found: 0, pdfs_read: 0, error: message };
    }
  });

  const candidateLinksFound = results.reduce((total, result) => total + result.found, 0);
  const successfulSources = results.filter((result) => !result.error).length;
  const failedSources = results.length - successfulSources;
  const collectionStatus =
    failedSources === 0 ? "completed" : successfulSources === 0 ? "failed" : "partial";

  return NextResponse.json({
    // "success" means the collection request ran; collection_status reports
    // whether source retrieval succeeded completely, partially, or not at all.
    success: failedSources === 0,
    collection_status: collectionStatus,
    message: `Checked ${successfulSources} of ${dueSources.length} due official sources. ${failedSources} source(s) failed. New candidates await administrator review before publication.`,
    sources_checked: dueSources.length,
    sources_skipped: (allSources?.length || 0) - dueSources.length,
    candidate_links_found: candidateLinksFound,
    pdfs_processed: 0,
    pdfs_successfully_read: 0,
    force_all: forceAll,
    results,
  });
}
