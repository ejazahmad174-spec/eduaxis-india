-- Refresh known official career/admission source URLs that were returning
-- 404s or hostname/certificate errors. Keep source history and discoveries.
-- The next scheduled/manual collection rechecks these sources.

UPDATE public.government_job_sources
SET source_name = 'ICAI – Official Announcements & CA Examination Updates',
    source_url = 'https://www.icai.org/category/announcements',
    organization = 'The Institute of Chartered Accountants of India',
    default_notice_category = 'admission',
    last_checked_at = NULL,
    last_error = NULL,
    updated_at = now()
WHERE source_name ILIKE 'ICAI%';

UPDATE public.government_job_sources
SET source_name = 'NBEMS – Official Notices & Examination Updates',
    source_url = 'https://natboard.edu.in/deptnotice',
    organization = 'National Board of Examinations in Medical Sciences',
    default_notice_category = 'admission',
    last_checked_at = NULL,
    last_error = NULL,
    updated_at = now()
WHERE source_name ILIKE 'NBEMS%';

UPDATE public.government_job_sources
SET source_url = 'https://www.ibps.in/index.php/crp-updates/',
    organization = 'Institute of Banking Personnel Selection',
    default_notice_category = 'recruitment_notice',
    last_checked_at = NULL,
    last_error = NULL,
    updated_at = now()
WHERE source_name ILIKE 'IBPS%';

UPDATE public.government_job_sources
SET source_name = 'BITS Pilani – Official Admissions & BITSAT',
    source_url = 'https://admissions.bits-pilani.ac.in/index.html',
    organization = 'Birla Institute of Technology and Science, Pilani',
    default_notice_category = 'admission',
    last_checked_at = NULL,
    last_error = NULL,
    updated_at = now()
WHERE source_name ILIKE 'BITSAT%'
   OR source_url ILIKE '%bitsadmission.com%';
