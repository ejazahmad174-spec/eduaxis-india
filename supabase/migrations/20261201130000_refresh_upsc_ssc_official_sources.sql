-- Refresh the official recruitment source paths currently used by UPSC and SSC.
UPDATE public.government_job_sources
SET source_url = 'https://www.upsc.gov.in/advertisements/',
    source_name = 'UPSC Recruitment Advertisements',
    organization = 'Union Public Service Commission',
    state = 'All India',
    default_notice_category = 'recruitment_notice',
    check_interval_minutes = 1440,
    last_checked_at = null,
    last_success_at = null,
    last_error = null,
    is_active = true,
    updated_at = now()
WHERE source_url = 'https://www.upsc.gov.in/recruitment/recruitment-advertisement';

UPDATE public.government_job_sources
SET source_url = 'https://ssc.gov.in/home/notice-board',
    source_name = 'SSC Official Notice Board',
    organization = 'Staff Selection Commission',
    state = 'All India',
    default_notice_category = 'recruitment_notice',
    check_interval_minutes = 1440,
    last_checked_at = null,
    last_success_at = null,
    last_error = null,
    is_active = true,
    updated_at = now()
WHERE source_url = 'https://ssc.gov.in/';

INSERT INTO public.government_job_sources (
  source_name, organization, source_url, source_type, state,
  default_notice_category, check_interval_minutes, is_active
)
VALUES (
  'UPSC – Vacancies in the Commission',
  'Union Public Service Commission',
  'https://www.upsc.gov.in/vacancies-in-upsc/',
  'website', 'All India', 'recruitment_notice', 1440, true
)
ON CONFLICT (source_url) DO UPDATE
SET source_name = EXCLUDED.source_name,
    organization = EXCLUDED.organization,
    state = EXCLUDED.state,
    default_notice_category = EXCLUDED.default_notice_category,
    check_interval_minutes = EXCLUDED.check_interval_minutes,
    is_active = true,
    last_error = null,
    updated_at = now();
