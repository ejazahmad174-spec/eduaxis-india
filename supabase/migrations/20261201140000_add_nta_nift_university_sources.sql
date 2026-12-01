-- Add direct portals for RMS CET, UGC-NET, NIFT and university PhD admission.
-- These remain classified as admission/entrance updates and are never auto-published.

-- Replace the previously guessed NTA RIMCEE page with NTA's official documents
-- collection. RIMC's own notice page remains separately registered.
UPDATE public.government_job_sources
SET source_name = 'NTA – School Entrance Examination Documents (RIMCEE / RMS CET)',
    organization = 'National Testing Agency',
    source_url = 'https://exams.nta.nic.in/documents/',
    state = 'All India',
    default_notice_category = 'admission',
    check_interval_minutes = 1440,
    last_checked_at = null,
    last_success_at = null,
    last_error = null,
    is_active = true,
    updated_at = now()
WHERE source_name = 'NTA – RIMCEE RIMC Entrance Examination Portal'
  AND source_url = 'https://exams.nta.nic.in/rimcee/';

INSERT INTO public.government_job_sources (
  source_name, organization, source_url, source_type, state,
  default_notice_category, check_interval_minutes, is_active
)
VALUES
  ('NTA – Official National Entrance Exam Calendar',
   'National Testing Agency', 'https://www.nta.gov.in/exams/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – RMS CET Class VI & IX Admissions',
   'National Testing Agency / Rashtriya Military Schools',
   'https://exams.nta.nic.in/rmscet/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – UGC-NET Assistant Professor, JRF & PhD Eligibility',
   'National Testing Agency / University Grants Commission',
   'https://ugcnet.nta.nic.in/',
   'website', 'All India', 'admission', 1440, true),

  ('NIFT – NIFTEE UG, PG & PhD Admissions',
   'National Institute of Fashion Technology',
   'https://www.nift.ac.in/admissions',
   'website', 'All India', 'admission', 1440, true),

  ('BHU – University Admissions & PhD Research Notices',
   'Banaras Hindu University',
   'https://admission.bhu.ac.in/en',
   'website', 'Uttar Pradesh', 'admission', 1440, true),

  ('University of Allahabad – CRET / PhD Research Admissions',
   'University of Allahabad',
   'https://www.allduniv.ac.in/p/717/phd-admission-2026-2027',
   'website', 'Uttar Pradesh', 'admission', 1440, true)

ON CONFLICT (source_url) DO UPDATE
SET source_name = EXCLUDED.source_name,
    organization = EXCLUDED.organization,
    state = EXCLUDED.state,
    default_notice_category = EXCLUDED.default_notice_category,
    check_interval_minutes = EXCLUDED.check_interval_minutes,
    is_active = true,
    last_error = null,
    updated_at = now();
