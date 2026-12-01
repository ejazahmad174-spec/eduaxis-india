-- Expand EduAxis official sources for recruitment, school entrance,
-- diploma/ITI, UG, PG, teacher education and research admissions.
-- Every discovered item remains in the admin review queue; nothing is auto-published.

-- Correct the DCECE source label and point BSEB D.El.Ed monitoring at its
-- dedicated Board admissions portal instead of the general secondary site.
UPDATE public.government_job_sources
SET source_name = 'BCECEB – DCECE Polytechnic Admissions',
    organization = 'Bihar Combined Entrance Competitive Examination Board',
    updated_at = now()
WHERE source_url = 'https://bceceboard.bihar.gov.in/DCECEIndex.php';

UPDATE public.government_job_sources
SET source_url = 'https://www.bsebdeled.com/form',
    source_name = 'BSEB – D.El.Ed Joint Entrance & Admission Notices',
    organization = 'Bihar School Examination Board',
    state = 'Bihar',
    default_notice_category = 'admission',
    check_interval_minutes = 1440,
    is_active = true,
    last_error = null,
    updated_at = now()
WHERE source_name = 'BSEB – D.El.Ed Joint Entrance & Admission Notices'
  AND source_url = 'https://secondary.biharboardonline.com/';

INSERT INTO public.government_job_sources (
  source_name,
  organization,
  source_url,
  source_type,
  state,
  default_notice_category,
  check_interval_minutes,
  is_active
)
VALUES
  ('NVS – JNVST Class VI Candidate & Notice Portal',
   'Navodaya Vidyalaya Samiti', 'https://cbseitms.rcil.gov.in/nvs/',
   'website', 'All India', 'admission', 1440, true),

  ('NVS – JNVST Class IX Lateral Entry Portal',
   'Navodaya Vidyalaya Samiti', 'https://cbseitms.nic.in/2026/nvsix_9/',
   'website', 'All India', 'admission', 1440, true),

  ('RIMC – RIMCEE Official Notices',
   'Rashtriya Indian Military College', 'https://rimc.edu.in/notice.aspx',
   'website', 'All India', 'admission', 1440, true),

  ('SOF – School Science, Mathematics & Subject Olympiads',
   'Science Olympiad Foundation', 'https://sofworld.org/exam-schedule',
   'website', 'All India', 'admission', 1440, true),

  ('HBCSE – National Science Olympiad Programme',
   'Homi Bhabha Centre for Science Education, TIFR',
   'https://olympiads.hbcse.tifr.res.in/science-olympiad-2026-2027/',
   'website', 'All India', 'admission', 1440, true),

  ('IAPT – National Standard Examinations & Junior Science Olympiad',
   'Indian Association of Physics Teachers', 'https://iapt.org.in/',
   'website', 'All India', 'admission', 1440, true),

  ('BCECEB – ITICAT Industrial Training Institute Admissions',
   'Bihar Combined Entrance Competitive Examination Board',
   'https://bceceboard.bihar.gov.in/ITICATIndex.php',
   'website', 'Bihar', 'admission', 1440, true),

  ('Bihar CET-BED – BRABU B.Ed Admission Notices',
   'Babasaheb Bhimrao Ambedkar Bihar University',
   'https://biharcetbed-brabu.in/',
   'website', 'Bihar', 'admission', 1440, true),

  ('BSEB – D.El.Ed Joint Entrance & Admission Notices',
   'Bihar School Examination Board', 'https://www.bsebdeled.com/form',
   'website', 'Bihar', 'admission', 1440, true),

  ('UP B.Ed JEE – Bundelkhand University',
   'Bundelkhand University, Jhansi', 'https://bujhansi.ac.in/upbedjee.html',
   'website', 'Uttar Pradesh', 'admission', 1440, true),

  ('UP D.El.Ed – Examination Regulatory Authority Notices',
   'Uttar Pradesh Examination Regulatory Authority',
   'https://updeled.gov.in/DefaultDELED.aspx',
   'website', 'Uttar Pradesh', 'admission', 1440, true),

  ('NTA – ICAR AIEEA PG & AICE JRF/SRF PhD Admissions',
   'National Testing Agency / Indian Council of Agricultural Research',
   'https://exams.nta.nic.in/icar/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – NCHM JEE Hotel Management Admissions',
   'National Testing Agency / National Council for Hotel Management',
   'https://exams.nta.nic.in/nchm-jee/',
   'website', 'All India', 'admission', 1440, true),

  ('CSIR-UGC NET – National Testing Agency',
   'National Testing Agency / Council of Scientific and Industrial Research',
   'https://csirnet.nta.nic.in/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – JEE Main Official Examination Notices',
   'National Testing Agency', 'https://jeemain.nta.nic.in/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – NEET UG Official Examination Notices',
   'National Testing Agency', 'https://neet.nta.nic.in/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – CUET UG Official Examination Notices',
   'National Testing Agency', 'https://cuet.nta.nic.in/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – CUET PG Official Examination Notices',
   'National Testing Agency', 'https://exams.nta.nic.in/cuet-pg/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – AISSEE Sainik School Entrance Portal',
   'National Testing Agency / Sainik Schools Society',
   'https://exams.nta.nic.in/sainik-school-society/',
   'website', 'All India', 'admission', 1440, true),

  ('NTA – RIMCEE RIMC Entrance Examination Portal',
   'National Testing Agency / Rashtriya Indian Military College',
   'https://exams.nta.nic.in/rimcee/',
   'website', 'All India', 'admission', 1440, true),

  ('NBEMS – NEET PG, GPAT & Postgraduate Medical Exam Notices',
   'National Board of Examinations in Medical Sciences',
   'https://webmail.natboard.edu.in/deptnotice',
   'website', 'All India', 'admission', 1440, true),

  ('AIIMS – INI-CET & Institute Medical Entrance Notices',
   'All India Institute of Medical Sciences',
   'https://www.aiimsexams.ac.in/',
   'website', 'All India', 'admission', 1440, true),

  ('XAT – Xavier Aptitude Test / XLRI Admissions',
   'XLRI – Xavier School of Management', 'https://xatonline.in/',
   'website', 'All India', 'admission', 1440, true),

  ('SNAP – Symbiosis National Aptitude Test',
   'Symbiosis International (Deemed University)', 'https://www.snaptest.org/',
   'website', 'All India', 'admission', 1440, true),

  ('MAT – Management Aptitude Test',
   'All India Management Association', 'https://mat.aima.in/',
   'website', 'All India', 'admission', 1440, true),

  ('ATMA – AIMS Test for Management Admissions',
   'Association of Indian Management Schools', 'https://www.atmaaims.com/',
   'website', 'All India', 'admission', 1440, true),

  ('NMAT by GMAC – Management Admissions',
   'Graduate Management Admission Council', 'https://www.mba.com/exams/nmat',
   'website', 'All India', 'admission', 1440, true)

ON CONFLICT (source_url) DO UPDATE
SET source_name = EXCLUDED.source_name,
    organization = EXCLUDED.organization,
    state = EXCLUDED.state,
    default_notice_category = EXCLUDED.default_notice_category,
    check_interval_minutes = EXCLUDED.check_interval_minutes,
    is_active = true,
    last_error = null,
    updated_at = now();

-- Keep the original NTA notices source as the national index. The collector
-- also checks its notices, exams catalogue and documents pages each cycle.
UPDATE public.government_job_sources
SET source_name = 'NTA – Official Notices, Exams & Documents Index',
    organization = 'National Testing Agency',
    default_notice_category = 'admission',
    check_interval_minutes = 1440,
    is_active = true,
    last_error = null,
    updated_at = now()
WHERE source_url = 'https://www.nta.gov.in/notices/';

-- Explicitly retain the state-level scholarship feed as an admission/update source.
UPDATE public.government_job_sources
SET default_notice_category = 'admission',
    check_interval_minutes = 1440,
    is_active = true,
    updated_at = now()
WHERE source_url = 'https://scert.bihar.gov.in/';
