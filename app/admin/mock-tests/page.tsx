
"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";
import AdminSidebar from '@/components/admin/AdminSidebar';
import { MOCK_TEST_SERIES_ADMIN_OPTIONS } from '@/lib/mock-test-series';

type Test = {
  id: string;
  title: string;
  title_hi?: string | null;
  exam_category: string;
  duration_minutes: number;
  total_marks: number;
  access_type: string;
  price: number | null;
  status: string;
  negative_marking?: number;
  pass_marks?: number | null;
  instructions?: string | null;
  instructions_hi?: string | null;
  title_ur?: string | null;
  instructions_ur?: string | null;
};

type QuestionLanguageMode = "bilingual" | "hindi" | "urdu";

function getQuestionLanguageMode(examCategory?: string | null): QuestionLanguageMode {
  const category = (examCategory || "").trim().toLowerCase();
  if (category.endsWith("urdu")) return "urdu";
  if (category.endsWith("hindi")) return "hindi";
  return "bilingual";
}

const BILINGUAL_HEADERS = [
  "Question (English)", "Question (Hindi)",
  "Option A (English)", "Option A (Hindi)",
  "Option B (English)", "Option B (Hindi)",
  "Option C (English)", "Option C (Hindi)",
  "Option D (English)", "Option D (Hindi)",
  "Correct Option", "Explanation (English)",
  "Explanation (Hindi)", "Marks"
];

const HINDI_HEADERS = [
  "Question (Hindi)", "Option A (Hindi)", "Option B (Hindi)",
  "Option C (Hindi)", "Option D (Hindi)", "Correct Option",
  "Explanation (Hindi)", "Marks"
];

const URDU_HEADERS = [
  "Question (Urdu)", "Option A (Urdu)", "Option B (Urdu)",
  "Option C (Urdu)", "Option D (Urdu)", "Correct Option",
  "Explanation (Urdu)", "Marks"
];

function getQuestionHeaders(mode: QuestionLanguageMode) {
  return mode === "urdu" ? URDU_HEADERS : mode === "hindi" ? HINDI_HEADERS : BILINGUAL_HEADERS;
}

export default function AdminMockTests() {
  const [tests, setTests] = useState<Test[]>([]);
  const [selected, setSelected] = useState("");
  const [questions, setQuestions] = useState<any[]>([]);
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // New test fields
  const [title, setTitle] = useState(
    "Bihar SLET 2026 - Library Science - Mock Test 1"
  );
  const [titleHi, setTitleHi] = useState(
    "बिहार SLET 2026 - पुस्तकालय विज्ञान - मॉक टेस्ट 1"
  );
  const [titleUr, setTitleUr] = useState("");
  const [instructionsUr, setInstructionsUr] = useState("");
  const [duration, setDuration] = useState("100");
  const [totalMarks, setTotalMarks] = useState("100");
  const [negative, setNegative] = useState("0");
  const [passMarks, setPassMarks] = useState("");
  const [instructions, setInstructions] = useState(
    "Choose the most appropriate answer. Each question has four options."
  );
  const [instructionsHi, setInstructionsHi] = useState(
    "सबसे उपयुक्त उत्तर चुनें। प्रत्येक प्रश्न के चार विकल्प हैं।"
  );
  const [newAccess, setNewAccess] = useState("free");
  const [newPrice, setNewPrice] = useState("0");
  const [examCategory, setExamCategory] = useState("SLET - Library Science");

  // Existing test editing
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editTitleHi, setEditTitleHi] = useState("");
  const [editTitleUr, setEditTitleUr] = useState("");
  const [editExamCategory, setEditExamCategory] = useState("SLET - Library Science");
  const [editDuration, setEditDuration] = useState("");
  const [editTotalMarks, setEditTotalMarks] = useState("");
  const [editNegative, setEditNegative] = useState("0");
  const [editPassMarks, setEditPassMarks] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editInstructionsHi, setEditInstructionsHi] = useState("");
  const [editInstructionsUr, setEditInstructionsUr] = useState("");
  const [editAccess, setEditAccess] = useState("free");
  const [editPrice, setEditPrice] = useState("0");

  async function loadTests() {
    if (!supabase) return;

    const { data, error } = await supabase
      .from("mock_tests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setTests((data || []) as Test[]);
      if (data?.length && !selected) setSelected(data[0].id);
    }

    setLoading(false);
  }

  async function checkAdmin() {
    if (!supabase) {
      setMessage("Supabase is not configured.");
      setLoading(false);
      return;
    }

    const { data } = await supabase.auth.getUser();

    if (!data.user) {
      window.location.href = "/admin/login";
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profile?.role !== "admin") {
      window.location.href = "/student/dashboard";
      return;
    }

    await loadTests();
  }

  useEffect(() => {
    checkAdmin();
  }, []);

  useEffect(() => {
    async function loadQuestions() {
      if (!supabase || !selected) {
        setQuestions([]);
        return;
      }

      const { data, error } = await supabase
        .from("mock_test_questions")
        .select("*")
        .eq("mock_test_id", selected)
        .order("sort_order");

      if (error) setMessage(error.message);
      else setQuestions(data || []);
    }

    loadQuestions();
  }, [selected]);

  async function createTest(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    const price = newAccess === "paid" ? Number(newPrice) : 0;

    if (newAccess === "paid" && (!Number.isFinite(price) || price <= 0)) {
      setMessage("Please enter a valid price for the paid test.");
      return;
    }

    if (Number(duration) <= 0 || Number(totalMarks) <= 0) {
      setMessage("Duration and total marks must be greater than zero.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Your admin session has expired. Please log in again.");
      }

      const { data: adminProfile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError || adminProfile?.role !== "admin") {
        throw new Error("Your current account is not recognised as an administrator. Sign out and log in again with the admin account.");
      }

      // A SECURITY DEFINER RPC performs the same admin check server-side and
      // creates the row as a draft, without relying on a client-supplied created_by.
      const questionMode = getQuestionLanguageMode(examCategory);
      const primaryTitle = questionMode === "bilingual" ? title.trim() : questionMode === "hindi" ? titleHi.trim() : titleUr.trim();
      if (!primaryTitle) {
        throw new Error(questionMode === "urdu" ? "Please enter the Urdu test title." : questionMode === "hindi" ? "Please enter the Hindi test title." : "Please enter both English and Hindi test titles.");
      }

      const { data, error } = await supabase.rpc("admin_create_mock_test", {
        p_title: questionMode === "bilingual" ? title.trim() : primaryTitle,
        p_title_hi: questionMode === "bilingual" ? titleHi.trim() : primaryTitle,
        p_exam_category: examCategory,
        p_duration_minutes: Number(duration),
        p_total_marks: Number(totalMarks),
        p_access_type: newAccess,
        p_price: price,
        p_negative_marking: Number(negative),
        p_pass_marks: passMarks === "" ? null : Number(passMarks),
        p_instructions: questionMode === "bilingual" ? instructions : null,
        p_instructions_hi: questionMode === "bilingual" ? instructionsHi : questionMode === "hindi" ? instructionsHi : null
      });

      if (error) throw error;
      if (!data || typeof data !== "object" || !("id" in data)) {
        throw new Error("The database created no test record. Please refresh and check Existing Mock Tests.");
      }

      let createdTest = data as Test;
      if (questionMode === "urdu") {
        const { data: urduTest, error: urduUpdateError } = await supabase
          .from("mock_tests")
          .update({ title_ur: titleUr.trim(), instructions_ur: instructionsUr.trim() || null })
          .eq("id", createdTest.id)
          .select()
          .single();
        if (urduUpdateError) throw urduUpdateError;
        createdTest = urduTest as Test;
      }
      setTests((current) => [createdTest, ...current]);
      setSelected(createdTest.id);
      setMessage("Mock test created successfully. It is saved as Draft in " + examCategory + ".");
    } catch (createError) {
      setMessage(
        "Could not create test: " +
          (createError instanceof Error ? createError.message : "Unexpected error.")
      );
    } finally {
      setBusy(false);
    }
  }

  function startEditing(test: Test) {
    setEditingId(test.id);
    setEditTitle(test.title || "");
    setEditTitleHi(test.title_hi || "");
    setEditTitleUr(test.title_ur || "");
    setEditExamCategory(test.exam_category || "SLET - Library Science");
    setEditDuration(String(test.duration_minutes));
    setEditTotalMarks(String(test.total_marks));
    setEditNegative(String(test.negative_marking ?? 0));
    setEditPassMarks(
      test.pass_marks === null || test.pass_marks === undefined
        ? ""
        : String(test.pass_marks)
    );
    setEditInstructions(test.instructions || "");
    setEditInstructionsHi(test.instructions_hi || "");
    setEditInstructionsUr(test.instructions_ur || "");
    setEditAccess(test.access_type || "free");
    setEditPrice(String(test.price ?? 0));
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveEditedTest(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !editingId) return;

    const price = editAccess === "paid" ? Number(editPrice) : 0;

    if (editAccess === "paid" && (!Number.isFinite(price) || price <= 0)) {
      setMessage("Please enter a valid price for the paid test.");
      return;
    }

    const questionMode = getQuestionLanguageMode(editExamCategory);
    const primaryTitle = questionMode === "bilingual" ? editTitle.trim() : questionMode === "hindi" ? editTitleHi.trim() : editTitleUr.trim();

    if (
      !primaryTitle ||
      (questionMode === "bilingual" && !editTitleHi.trim()) ||
      Number(editDuration) <= 0 ||
      Number(editTotalMarks) <= 0
    ) {
      setMessage("Please complete the title for this subject's question language, duration and total marks.");
      return;
    }

    setBusy(true);
    setMessage("");

    const { data, error } = await supabase
      .from("mock_tests")
      .update({
        title: questionMode === "bilingual" ? editTitle.trim() : primaryTitle,
        title_hi: questionMode === "bilingual" ? editTitleHi.trim() : primaryTitle,
        title_ur: questionMode === "urdu" ? editTitleUr.trim() : null,
        exam_category: editExamCategory,
        duration_minutes: Number(editDuration),
        total_marks: Number(editTotalMarks),
        negative_marking: Number(editNegative),
        pass_marks: editPassMarks === "" ? null : Number(editPassMarks),
        instructions: questionMode === "bilingual" ? editInstructions : null,
        instructions_hi: questionMode === "bilingual" ? editInstructionsHi : questionMode === "hindi" ? editInstructionsHi : null,
        instructions_ur: questionMode === "urdu" ? editInstructionsUr : null,
        access_type: editAccess,
        price
      })
      .eq("id", editingId)
      .select()
      .single();

    if (error) {
      setMessage("Could not update test: " + error.message);
    } else {
      setTests((current) =>
        current.map((test) =>
          test.id === editingId ? (data as Test) : test
        )
      );
      setMessage("Test details updated successfully.");
      setEditingId("");
    }

    setBusy(false);
  }

  function downloadTemplate() {
    const selectedTest = tests.find((test) => test.id === selected);
    const mode = getQuestionLanguageMode(selectedTest?.exam_category);
    const headers = getQuestionHeaders(mode);
    const worksheet = XLSX.utils.aoa_to_sheet([headers]);
    const workbook = XLSX.utils.book_new();
    const sheetName = mode === "urdu" ? "Urdu Questions" : mode === "hindi" ? "Hindi Questions" : "English Hindi Questions";
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    const fileName = mode === "urdu"
      ? "EduAxis_Urdu_Questions_Template.xlsx"
      : mode === "hindi"
        ? "EduAxis_Hindi_Questions_Template.xlsx"
        : "EduAxis_Bilingual_Mock_Test_Template.xlsx";
    XLSX.writeFile(workbook, fileName);
  }

  async function readExcel(file: File) {
    setPreview([]);
    setErrors([]);
    setMessage("");

    const selectedTest = tests.find((test) => test.id === selected);
    const mode = getQuestionLanguageMode(selectedTest?.exam_category);
    const modeLabel = mode === "urdu" ? "Urdu" : mode === "hindi" ? "Hindi" : "English-Hindi";

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("No worksheet found in the Excel file.");

      const rows = XLSX.utils.sheet_to_json<any>(sheet, { defval: "" });
      if (!rows.length) throw new Error("No questions found in the Excel file.");

      const requiredHeaders = getQuestionHeaders(mode);
      const headers = Object.keys(rows[0]).map((key) => key.trim().toLowerCase());
      const missing = requiredHeaders.filter((header) => !headers.includes(header.toLowerCase()));
      if (missing.length) {
        throw new Error("Missing column headings for this subject: " + missing.join(", "));
      }

      const parsed: any[] = [];
      const problems: string[] = [];
      const seen = new Set<string>();

      rows.forEach((row, index) => {
        const values: Record<string, any> = {};
        Object.entries(row).forEach(([key, value]) => {
          values[key.trim().toLowerCase()] = value;
        });

        const value = (key: string) => String(values[key] ?? "").trim();
        const correct = value("correct option").toUpperCase();
        const marks = values.marks === "" || values.marks === undefined ? 1 : Number(values.marks);
        const rowNumber = index + 2;
        let questionIdentity = "";
        let questionRecord: any = null;

        if (mode === "bilingual") {
          const question = value("question (english)");
          const questionHi = value("question (hindi)");
          const options = {
            A: value("option a (english)"),
            B: value("option b (english)"),
            C: value("option c (english)"),
            D: value("option d (english)")
          };
          const optionsHi = {
            A: value("option a (hindi)"),
            B: value("option b (hindi)"),
            C: value("option c (hindi)"),
            D: value("option d (hindi)")
          };
          const explanation = value("explanation (english)");
          const explanationHi = value("explanation (hindi)");

          if (!question) problems.push(`Row ${rowNumber}: English question is missing.`);
          if (!questionHi) problems.push(`Row ${rowNumber}: Hindi question is missing.`);
          if (Object.values(options).some((text) => !text)) problems.push(`Row ${rowNumber}: All English options are required.`);
          if (Object.values(optionsHi).some((text) => !text)) problems.push(`Row ${rowNumber}: All Hindi options are required.`);

          questionIdentity = question.toLocaleLowerCase();
          questionRecord = {
            question_text: question,
            question_text_hi: questionHi,
            options,
            options_hi: optionsHi,
            correct_option: correct,
            explanation: explanation || null,
            explanation_hi: explanationHi || null,
            marks,
            sort_order: index + 1
          };
          if (questionHi && seen.has(questionHi.toLocaleLowerCase())) {
            problems.push(`Row ${rowNumber}: Duplicate Hindi question.`);
          }
          if (questionIdentity && seen.has(questionIdentity)) {
            problems.push(`Row ${rowNumber}: Duplicate English question.`);
          }
          if (questionHi) seen.add(questionHi.toLocaleLowerCase());
        } else if (mode === "hindi") {
          const questionHi = value("question (hindi)");
          const optionsHi = {
            A: value("option a (hindi)"),
            B: value("option b (hindi)"),
            C: value("option c (hindi)"),
            D: value("option d (hindi)")
          };
          const explanationHi = value("explanation (hindi)");

          if (!questionHi) problems.push(`Row ${rowNumber}: Hindi question is missing.`);
          if (Object.values(optionsHi).some((text) => !text)) problems.push(`Row ${rowNumber}: All four Hindi options are required.`);

          questionIdentity = questionHi.toLocaleLowerCase();
          // The legacy non-null English columns retain the same Hindi text for
          // schema compatibility. The student interface only reads Hindi fields.
          questionRecord = {
            question_text: questionHi,
            question_text_hi: questionHi,
            options: optionsHi,
            options_hi: optionsHi,
            correct_option: correct,
            explanation: explanationHi || null,
            explanation_hi: explanationHi || null,
            marks,
            sort_order: index + 1
          };
        } else {
          const questionUr = value("question (urdu)");
          const optionsUr = {
            A: value("option a (urdu)"),
            B: value("option b (urdu)"),
            C: value("option c (urdu)"),
            D: value("option d (urdu)")
          };
          const explanationUr = value("explanation (urdu)");

          if (!questionUr) problems.push(`Row ${rowNumber}: Urdu question is missing.`);
          if (Object.values(optionsUr).some((text) => !text)) problems.push(`Row ${rowNumber}: All four Urdu options are required.`);

          questionIdentity = questionUr.toLocaleLowerCase();
          // The legacy required columns mirror the Urdu source; students are
          // served question_text_ur/options_ur only and never see a translation.
          questionRecord = {
            question_text: questionUr,
            question_text_ur: questionUr,
            options: optionsUr,
            options_ur: optionsUr,
            correct_option: correct,
            explanation: explanationUr || null,
            explanation_ur: explanationUr || null,
            marks,
            sort_order: index + 1
          };
        }

        if (!["A", "B", "C", "D"].includes(correct)) {
          problems.push(`Row ${rowNumber}: Correct Option must be A, B, C or D.`);
        }
        if (!Number.isFinite(marks) || marks <= 0) {
          problems.push(`Row ${rowNumber}: Marks must be positive.`);
        }
        if (questionIdentity && seen.has(questionIdentity)) {
          problems.push(`Row ${rowNumber}: Duplicate question in the selected language.`);
        }
        if (questionIdentity) seen.add(questionIdentity);

        if (
          questionIdentity &&
          ["A", "B", "C", "D"].includes(correct) &&
          Number.isFinite(marks) && marks > 0 &&
          (mode === "bilingual"
            ? !!questionRecord.question_text_hi && Object.values(questionRecord.options_hi).every(Boolean) && Object.values(questionRecord.options).every(Boolean)
            : mode === "hindi"
              ? !!questionRecord.question_text_hi && Object.values(questionRecord.options_hi).every(Boolean)
              : !!questionRecord.question_text_ur && Object.values(questionRecord.options_ur).every(Boolean))
        ) {
          parsed.push(questionRecord);
        }
      });

      setErrors(problems);
      setPreview(parsed);
      if (problems.length) {
        setMessage("Please correct the Excel errors and select the file again.");
      } else {
        setMessage(`${parsed.length} ${modeLabel} questions passed validation. Review them before uploading.`);
      }
    } catch (error: any) {
      setMessage(error.message || "Unable to read this Excel file.");
    }
  }

  async function uploadQuestions() {
    if (!supabase || !selected || !preview.length || errors.length) return;

    const mode = getQuestionLanguageMode(tests.find((test) => test.id === selected)?.exam_category);
    const getIdentity = (question: any) => (
      mode === "urdu" ? question.question_text_ur :
      mode === "hindi" ? question.question_text_hi :
      question.question_text
    );
    const existing = new Set<string>();
    questions.forEach((question) => {
      const identity = getIdentity(question);
      if (identity) existing.add(String(identity).trim().toLocaleLowerCase());
    });

    const fresh = preview.filter((question) => {
      const identity = getIdentity(question);
      return identity && !existing.has(String(identity).trim().toLocaleLowerCase());
    });

    if (!fresh.length) {
      setMessage("All these questions already exist in this test.");
      return;
    }

    const start =
      questions.reduce((max, question) => Math.max(max, question.sort_order || 0), 0) + 1;

    setBusy(true);
    const { error } = await supabase
      .from("mock_test_questions")
      .insert(fresh.map((question, index) => ({
        ...question,
        mock_test_id: selected,
        sort_order: start + index
      })));

    if (error) {
      setMessage("Upload failed: " + error.message);
    } else {
      setMessage(
        `${fresh.length} questions uploaded successfully. ${preview.length - fresh.length} duplicates skipped.`
      );
      setPreview([]);
      const { data } = await supabase
        .from("mock_test_questions")
        .select("*")
        .eq("mock_test_id", selected)
        .order("sort_order");
      setQuestions(data || []);
    }
    setBusy(false);
  }

  async function changeStatus(test: Test, status: string) {
    if (!supabase || busy) return;

    if (status === "published") {
      setBusy(true);
      setMessage("");

      try {
        // Reload questions before publishing so the check uses current database data.
        const { data: questionRows, error: questionError } = await supabase
          .from("mock_test_questions")
          .select("id, question_text, question_text_hi, question_text_ur, options, options_hi, options_ur, correct_option, marks")
          .eq("mock_test_id", test.id)
          .order("sort_order");

        if (questionError) throw questionError;

        const publishQuestions = questionRows || [];
        if (publishQuestions.length === 0) {
          setMessage("Publishing blocked: add questions to this test before publishing.");
          return;
        }

        const questionMode = getQuestionLanguageMode(test.exam_category);
        const displayTitle = questionMode === "urdu"
          ? (test.title_ur || "")
          : questionMode === "hindi"
            ? (test.title_hi || "")
            : test.title;

        if (!displayTitle?.trim()) {
          setMessage("Publishing blocked: the test title in its required question language is missing.");
          return;
        }

        const duplicatePublished = tests.find((item) => {
          if (item.id === test.id || item.status !== "published") return false;
          const itemMode = getQuestionLanguageMode(item.exam_category);
          const itemTitle = itemMode === "urdu" ? item.title_ur : itemMode === "hindi" ? item.title_hi : item.title;
          return !!itemTitle && itemTitle.trim().toLocaleLowerCase() === displayTitle.trim().toLocaleLowerCase();
        });

        if (duplicatePublished) {
          setMessage(
            "Publishing blocked: another published test already has this title. Rename this test so students can distinguish the two tests."
          );
          return;
        }

        if (
          !Number.isFinite(Number(test.duration_minutes)) ||
          Number(test.duration_minutes) <= 0 ||
          !Number.isFinite(Number(test.total_marks)) ||
          Number(test.total_marks) <= 0
        ) {
          setMessage("Publishing blocked: duration and total marks must be greater than zero.");
          return;
        }

        if (
          !Number.isFinite(Number(test.negative_marking ?? 0)) ||
          Number(test.negative_marking ?? 0) < 0 ||
          (test.pass_marks !== null &&
            test.pass_marks !== undefined &&
            (!Number.isFinite(Number(test.pass_marks)) ||
              Number(test.pass_marks) < 0 ||
              Number(test.pass_marks) > Number(test.total_marks)))
        ) {
          setMessage("Publishing blocked: check the negative-marking and pass-mark settings.");
          return;
        }

        if (
          test.access_type === "paid" &&
          (!Number.isFinite(Number(test.price)) || Number(test.price) <= 0)
        ) {
          setMessage("Publishing blocked: a paid test must have a valid price greater than zero.");
          return;
        }

        let marksTotal = 0;
        const invalidQuestions: number[] = [];

        publishQuestions.forEach((question, index) => {
          marksTotal += Number(question.marks) || 0;

          const options = question.options || {};
          const optionsHi = question.options_hi || {};
          const optionsUr = question.options_ur || {};
          const hasFourOptions = (source: Record<string, string>) =>
            ["A", "B", "C", "D"].every((key) =>
              typeof source[key] === "string" && source[key].trim().length > 0
            );

          const languageContentValid = questionMode === "bilingual"
            ? typeof question.question_text === "string" &&
              question.question_text.trim().length > 0 &&
              typeof question.question_text_hi === "string" &&
              question.question_text_hi.trim().length > 0 &&
              hasFourOptions(options) && hasFourOptions(optionsHi)
            : questionMode === "hindi"
              ? typeof question.question_text_hi === "string" &&
                question.question_text_hi.trim().length > 0 &&
                hasFourOptions(optionsHi)
              : typeof question.question_text_ur === "string" &&
                question.question_text_ur.trim().length > 0 &&
                hasFourOptions(optionsUr);

          const valid =
            languageContentValid &&
            ["A", "B", "C", "D"].includes(question.correct_option) &&
            Number.isFinite(Number(question.marks)) &&
            Number(question.marks) > 0;

          if (!valid) invalidQuestions.push(index + 1);
        });

        if (invalidQuestions.length > 0) {
          const shown = invalidQuestions.slice(0, 8).join(", ");
          const extra = invalidQuestions.length > 8
            ? ` and ${invalidQuestions.length - 8} more`
            : "";
          setMessage(
            `Publishing blocked: complete the required ${questionMode === "urdu" ? "Urdu" : questionMode === "hindi" ? "Hindi" : "English and Hindi"} question text, all four options, correct option and positive marks for question(s) ${shown}${extra}.`
          );
          return;
        }

        if (Math.abs(marksTotal - Number(test.total_marks)) > 0.01) {
          setMessage(
            `Publishing blocked: question marks total ${marksTotal.toFixed(2)}, but this test is configured for ${Number(test.total_marks).toFixed(2)} marks. Adjust the questions or test total before publishing.`
          );
          return;
        }

        const confirmed = window.confirm(
          `Publish "${displayTitle}"?\n\nQuestions: ${publishQuestions.length}\nMaximum marks: ${Number(test.total_marks).toFixed(2)}\nAccess: ${test.access_type === "paid" ? `Paid (₹${Number(test.price).toFixed(2)})` : "Free"}\n\nStudents will be able to see this test.`
        );

        if (!confirmed) return;
      } catch (validationError) {
        setMessage(
          validationError instanceof Error
            ? "Could not validate this test: " + validationError.message
            : "Could not validate this test before publishing."
        );
        return;
      } finally {
        setBusy(false);
      }
    }

    setBusy(true);
    try {
      const { data, error } = await supabase
        .from("mock_tests")
        .update({ status })
        .eq("id", test.id)
        .select()
        .single();

      if (error) {
        setMessage(error.message);
      } else {
        setTests((current) =>
          current.map((t) => (t.id === test.id ? (data as Test) : t))
        );
        setMessage(status === "published" ? "Test published." : "Test moved to Draft.");
      }
    } catch (statusError) {
      setMessage(
        statusError instanceof Error
          ? "Could not change test status: " + statusError.message
          : "Could not change test status."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteTest(test: Test) {
    if (!supabase || busy) return;

    if (test.status === "published") {
      setMessage("Please unpublish this test before deleting it. This prevents removing a test that is currently visible to students.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${test.title}"?

This permanently deletes the test and its attached questions. Tests with student attempts, purchases or payment records cannot be deleted. This action cannot be undone.`
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      const { data, error } = await supabase.rpc("admin_delete_mock_test", {
        p_test_id: test.id
      });

      if (error) throw error;
      if (!data || data.deleted !== true) {
        throw new Error("The database did not confirm deletion. Refresh the page and check the test list.");
      }

      const remainingTests = tests.filter((item) => item.id !== test.id);
      setTests(remainingTests);

      if (selected === test.id) {
        setSelected(remainingTests[0]?.id || "");
        setQuestions([]);
      }

      if (editingId === test.id) {
        setEditingId("");
      }

      setMessage("Test deleted successfully. Its attached draft questions were removed; student and payment history is protected.");
    } catch (deleteError) {
      setMessage(
        "Could not delete test: " +
          (deleteError instanceof Error ? deleteError.message : "Unexpected error.")
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteQuestion(id: string) {
    if (!supabase || !window.confirm("Delete this question?")) return;

    const { error } = await supabase
      .from("mock_test_questions")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
    } else {
      setQuestions((current) => current.filter((q) => q.id !== id));
      setMessage("Question deleted.");
    }
  }

  if (loading) {
    return <main style={{ padding: 30 }}>Loading Mock Test Admin...</main>;
  }

  const selectedTest = tests.find((t) => t.id === selected);
  const selectedQuestionMode = getQuestionLanguageMode(selectedTest?.exam_category);
  const selectedQuestionLanguageLabel = selectedQuestionMode === "urdu" ? "Urdu" : selectedQuestionMode === "hindi" ? "Hindi" : "English-Hindi";

  return (
    <div className="admin-shell">
      <AdminSidebar />
      <section className="admin-main">
        <main style={{ maxWidth: 1100, margin: "auto", padding: 24, color: "#172033" }}>
      <style jsx>{`
        .card {
          background: white;
          border: 1px solid #ddd;
          border-radius: 12px;
          padding: 20px;
          margin: 18px 0;
        }
        .grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        label {
          display: block;
          font-weight: 600;
          margin-bottom: 5px;
        }
        input, textarea, select {
          width: 100%;
          padding: 10px;
          border: 1px solid #bbb;
          border-radius: 7px;
          margin-bottom: 12px;
        }
        button {
          padding: 10px 14px;
          border: 0;
          border-radius: 7px;
          background: #174ea6;
          color: white;
          cursor: pointer;
          margin: 4px;
        }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        .danger-button {
          background: #b42318;
        }
        .danger-button:hover:not(:disabled) {
          background: #8f1d14;
        }
        .notice {
          padding: 12px;
          background: #eef5ff;
          border-radius: 8px;
          margin: 12px 0;
        }
        .error {
          padding: 12px;
          background: #fff0f0;
          color: #a00;
          border-radius: 8px;
        }
        table { width: 100%; border-collapse: collapse; }
        th, td {
          border-bottom: 1px solid #ddd;
          padding: 9px;
          text-align: left;
          vertical-align: top;
        }
        @media (max-width: 650px) {
          .grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <h1>Mock Test Management</h1>
      <p>Create English-Hindi bilingual tests, Hindi-only tests, or Urdu-only tests. Question upload templates adapt to the selected subject.</p>
      <p><a href="/admin/dashboard">← Back to Admin Dashboard</a></p>

      {message && <div className="notice">{message}</div>}

      {errors.length > 0 && (
        <div className="error">
          <strong>Excel errors:</strong>
          <ul>
            {errors.slice(0, 30).map((x, i) => <li key={i}>{x}</li>)}
          </ul>
          {errors.length > 30 && <p>Only the first 30 errors are shown.</p>}
        </div>
      )}

      {editingId && (
        <section className="card">
          <h2>Edit Existing Mock Test</h2>

          <form onSubmit={saveEditedTest}>
            {getQuestionLanguageMode(editExamCategory) === "bilingual" ? (
              <>
                <label>Test title (English)</label>
                <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
                <label>Test title (Hindi)</label>
                <input value={editTitleHi} onChange={(e) => setEditTitleHi(e.target.value)} required />
              </>
            ) : getQuestionLanguageMode(editExamCategory) === "hindi" ? (
              <>
                <label>Test title (Hindi only)</label>
                <input value={editTitleHi} onChange={(e) => setEditTitleHi(e.target.value)} required />
              </>
            ) : (
              <>
                <label>Test title (Urdu only)</label>
                <input dir="rtl" lang="ur" value={editTitleUr} onChange={(e) => setEditTitleUr(e.target.value)} required />
              </>
            )}

            <label>Test series / Examination</label>
            <select value={editExamCategory} onChange={(e) => setEditExamCategory(e.target.value)} required>
              {MOCK_TEST_SERIES_ADMIN_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <div className="grid">
              <div>
                <label>Duration (minutes)</label>
                <input type="number" min="1" value={editDuration} onChange={(e) => setEditDuration(e.target.value)} required />
              </div>
              <div>
                <label>Total marks</label>
                <input type="number" min="1" value={editTotalMarks} onChange={(e) => setEditTotalMarks(e.target.value)} required />
              </div>
              <div>
                <label>Negative marking per wrong answer</label>
                <input type="number" min="0" step="0.01" value={editNegative} onChange={(e) => setEditNegative(e.target.value)} />
              </div>
              <div>
                <label>Pass marks (optional)</label>
                <input type="number" min="0" step="0.01" value={editPassMarks} onChange={(e) => setEditPassMarks(e.target.value)} />
              </div>
            </div>

            <label>Access type</label>
            <select value={editAccess} onChange={(e) => {
              setEditAccess(e.target.value);
              if (e.target.value === "free") setEditPrice("0");
            }}>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>

            {editAccess === "paid" && (
              <>
                <label>
                  {tests.find((test) => test.id === editingId)?.exam_category?.startsWith("BSEB Class XII -")
                    ? "Reference price per test (₹)"
                    : "Price (₹)"}
                </label>
                <input type="number" min="1" step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required />
                {tests.find((test) => test.id === editingId)?.exam_category?.startsWith("BSEB Class XII -") && (
                  <p className="muted">
                    Student checkout is one ₹99 payment for the complete subject bundle of 10 premium tests. This reference price is not charged separately per test.
                  </p>
                )}
              </>
            )}

            {getQuestionLanguageMode(editExamCategory) === "bilingual" ? (
              <>
                <label>Student instructions (English)</label>
                <textarea rows={3} value={editInstructions} onChange={(e) => setEditInstructions(e.target.value)} />
                <label>Student instructions (Hindi)</label>
                <textarea rows={3} value={editInstructionsHi} onChange={(e) => setEditInstructionsHi(e.target.value)} />
              </>
            ) : getQuestionLanguageMode(editExamCategory) === "hindi" ? (
              <>
                <label>Student instructions (Hindi only)</label>
                <textarea rows={3} value={editInstructionsHi} onChange={(e) => setEditInstructionsHi(e.target.value)} />
              </>
            ) : (
              <>
                <label>Student instructions (Urdu only)</label>
                <textarea rows={3} dir="rtl" lang="ur" value={editInstructionsUr} onChange={(e) => setEditInstructionsUr(e.target.value)} />
              </>
            )}

            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save Test Changes"}
            </button>
            <button type="button" onClick={() => setEditingId("")}>
              Cancel
            </button>
          </form>
        </section>
      )}

      <section className="card">
        <h2>Create a New Mock Test</h2>

        <form onSubmit={createTest}>
          {getQuestionLanguageMode(examCategory) === "bilingual" ? (
            <>
              <label>Test title (English)</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required />
              <label>Test title (Hindi)</label>
              <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} required />
            </>
          ) : getQuestionLanguageMode(examCategory) === "hindi" ? (
            <>
              <label>Test title (Hindi only)</label>
              <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} required />
            </>
          ) : (
            <>
              <label>Test title (Urdu only)</label>
              <input dir="rtl" lang="ur" value={titleUr} onChange={(e) => setTitleUr(e.target.value)} required />
            </>
          )}

          <label>Test series / Examination</label>
          <select value={examCategory} onChange={(e) => setExamCategory(e.target.value)} required>
            {MOCK_TEST_SERIES_ADMIN_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>

          <div className="grid">
            <div>
              <label>Duration (minutes)</label>
              <input type="number" min="1" value={duration} onChange={(e) => setDuration(e.target.value)} required />
            </div>
            <div>
              <label>Total marks</label>
              <input type="number" min="1" value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} required />
            </div>
            <div>
              <label>Negative marking per wrong answer</label>
              <input type="number" min="0" step="0.01" value={negative} onChange={(e) => setNegative(e.target.value)} />
            </div>
            <div>
              <label>Pass marks (optional)</label>
              <input type="number" min="0" step="0.01" value={passMarks} onChange={(e) => setPassMarks(e.target.value)} />
            </div>
          </div>

          <label>Access type</label>
          <select value={newAccess} onChange={(e) => {
            setNewAccess(e.target.value);
            if (e.target.value === "free") setNewPrice("0");
          }}>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>

          {newAccess === "paid" && (
            <>
              <label>{examCategory.startsWith("BSEB Class XII -") ? "Reference price per test (₹)" : "Price (₹)"}</label>
              <input type="number" min="1" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} required />
              {examCategory.startsWith("BSEB Class XII -") && (
                <p className="muted">
                  Students pay ₹99 once for all 10 premium tests in this subject. This reference price is not charged separately per test.
                </p>
              )}
            </>
          )}

          {getQuestionLanguageMode(examCategory) === "bilingual" ? (
            <>
              <label>Student instructions (English)</label>
              <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={3} />
              <label>Student instructions (Hindi)</label>
              <textarea value={instructionsHi} onChange={(e) => setInstructionsHi(e.target.value)} rows={3} />
            </>
          ) : getQuestionLanguageMode(examCategory) === "hindi" ? (
            <>
              <label>Student instructions (Hindi only)</label>
              <textarea value={instructionsHi} onChange={(e) => setInstructionsHi(e.target.value)} rows={3} />
            </>
          ) : (
            <>
              <label>Student instructions (Urdu only)</label>
              <textarea dir="rtl" lang="ur" value={instructionsUr} onChange={(e) => setInstructionsUr(e.target.value)} rows={3} />
            </>
          )}

          <p>
            <strong>Examination:</strong> {examCategory} |
            <strong> Initial status:</strong> Draft
          </p>

          <button type="submit" disabled={busy}>
            {busy ? "Saving..." : "Create Mock Test"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Existing Mock Tests</h2>
        <p className="muted">
          Showing tests for: <strong>{examCategory}</strong>
        </p>

        {tests.filter((test) => test.exam_category === examCategory).length === 0 && (
          <p>No mock tests have been created for this test series yet.</p>
        )}

        {tests.filter((test) => test.exam_category === examCategory).map((test) => (
          <div key={test.id} style={{ borderBottom: "1px solid #ddd", padding: "12px 0" }}>
            <strong>{
              getQuestionLanguageMode(test.exam_category) === "urdu"
                ? test.title_ur || "Urdu title not set"
                : getQuestionLanguageMode(test.exam_category) === "hindi"
                  ? test.title_hi || "Hindi title not set"
                  : test.title
            }</strong>
            {getQuestionLanguageMode(test.exam_category) === "bilingual" && test.title_hi && <p>{test.title_hi}</p>}
            <p>
              {test.exam_category} · {test.duration_minutes} minutes ·
              {" "}{test.total_marks} marks · {test.access_type === "paid" ? `Paid · ₹${test.price ?? 0}` : "Free"} · {test.status}
            </p>

            <button onClick={() => startEditing(test)}>Edit Test</button>
            <button onClick={() => setSelected(test.id)}>Manage Questions</button>

            {test.status === "published" ? (
              <button onClick={() => changeStatus(test, "draft")} disabled={busy}>Unpublish</button>
            ) : (
              <button onClick={() => changeStatus(test, "published")} disabled={busy}>Publish</button>
            )}
            <button
              type="button"
              className="danger-button"
              onClick={() => deleteTest(test)}
              disabled={busy}
              title={test.status === "published" ? "Unpublish this test before deleting it" : "Delete this test"}
            >
              Delete Test
            </button>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Subject-specific Excel Question Upload</h2>

        {selectedTest ? (
          <>
            <p><strong>Selected test:</strong> {
              selectedQuestionMode === "urdu"
                ? selectedTest.title_ur || selectedTest.title
                : selectedQuestionMode === "hindi"
                  ? selectedTest.title_hi || selectedTest.title
                  : selectedTest.title
            }</p>
            {selectedQuestionMode === "bilingual" ? (
              <p>Enter every question and all four options in both English and Hindi. The correct option is shared by both languages.</p>
            ) : selectedQuestionMode === "hindi" ? (
              <p>Hindi subject: enter the question, all four options and explanation in Hindi only. Students will see Hindi only.</p>
            ) : (
              <p dir="rtl" lang="ur">اردو مضمون: سوال، چاروں اختیارات اور وضاحت صرف اردو میں درج کریں۔ طلبہ کو صرف اردو دکھائی جائے گی۔</p>
            )}

            <button type="button" onClick={downloadTemplate}>
              Download {selectedQuestionLanguageLabel} Excel Template
            </button>

            <label>Upload completed Excel file (.xlsx or .xls)</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) readExcel(file);
                e.currentTarget.value = "";
              }}
            />

            {preview.length > 0 && (
              <>
                <h3>Preview: {preview.length} valid {selectedQuestionLanguageLabel} questions</h3>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      {selectedQuestionMode === "bilingual" ? (
                        <>
                          <th>Question (English)</th>
                          <th>Question (Hindi)</th>
                        </>
                      ) : (
                        <th>Question ({selectedQuestionLanguageLabel})</th>
                      )}
                      <th>Correct answer</th>
                      <th>Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 5).map((q, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        {selectedQuestionMode === "bilingual" ? (
                          <>
                            <td>{q.question_text}</td>
                            <td>{q.question_text_hi}</td>
                          </>
                        ) : (
                          <td>{selectedQuestionMode === "urdu" ? q.question_text_ur : q.question_text_hi}</td>
                        )}
                        <td>{q.correct_option}</td>
                        <td>{q.marks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <button onClick={uploadQuestions} disabled={busy || errors.length > 0}>
                  {busy ? "Uploading..." : `Upload ${preview.length} Questions`}
                </button>

                <button onClick={() => {
                  setPreview([]);
                  setErrors([]);
                }}>
                  Clear Preview
                </button>
              </>
            )}
          </>
        ) : (
          <p>Create or select a test first.</p>
        )}
      </section>

      <section className="card">
        <h2>Question Bank ({questions.length})</h2>

        {questions.map((q, i) => (
          <div key={q.id} style={{ borderBottom: "1px solid #ddd", padding: 10 }}>
            <strong>{i + 1}. {
              selectedQuestionMode === "urdu"
                ? q.question_text_ur || q.question_text
                : selectedQuestionMode === "hindi"
                  ? q.question_text_hi || q.question_text
                  : q.question_text
            }</strong>
            {selectedQuestionMode === "bilingual" && q.question_text_hi && <p>{q.question_text_hi}</p>}
            <p>Correct answer: {q.correct_option} | Marks: {q.marks}</p>
            <button onClick={() => deleteQuestion(q.id)}>Delete question</button>
          </div>
        ))}

        {selected && questions.length === 0 && <p>No questions uploaded yet.</p>}
      </section>
    </main>
      </section>
    </div>
  );
}
