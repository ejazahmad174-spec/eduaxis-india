-- Government Jobs & Daily Updates launch readiness.
-- Exam/admission notices remain separate from recruitment vacancies.

ALTER TABLE public.government_job_sources
  ADD COLUMN IF NOT EXISTS default_notice_category text NOT NULL DEFAULT 'recruitment_notice';

ALTER TABLE public.government_job_sources
  DROP CONSTRAINT IF EXISTS government_job_sources_default_notice_category_check;

ALTER TABLE public.government_job_sources
  ADD CONSTRAINT government_job_sources_default_notice_category_check
  CHECK (default_notice_category IN (
    'government_job',
    'recruitment_notice',
    'admit_card',
    'result_answer_key',
    'syllabus',
    'admission',
    'other_update'
  ));

ALTER TABLE public.government_job_discoveries
  DROP CONSTRAINT IF EXISTS government_job_discoveries_notice_category_check;

ALTER TABLE public.government_job_discoveries
  ADD CONSTRAINT government_job_discoveries_notice_category_check
  CHECK (notice_category IN (
    'government_job',
    'recruitment_notice',
    'admit_card',
    'result_answer_key',
    'syllabus',
    'admission',
    'other_update'
  ));

CREATE INDEX IF NOT EXISTS idx_government_job_sources_category_active
  ON public.government_job_sources (default_notice_category, is_active);

-- Keep the previous UGC-specific source record and its history, but move its
-- endpoint to the official NTA notices hub which publishes UGC-NET, CSIR-NET,
-- AISSEE, RMS CET, RIMCEE, JEE, NEET, CUET, ICAR and other exam notices.
UPDATE public.government_job_sources
SET source_name = 'NTA Official Notices & Examination Updates',
    organization = 'National Testing Agency',
    source_url = 'https://www.nta.gov.in/notices/',
    source_type = 'website',
    state = 'All India',
    default_notice_category = 'admission',
    is_active = true,
    check_interval_minutes = 1440,
    last_error = NULL,
    updated_at = now()
WHERE source_name = 'UGC Recruitment'
   OR source_url = 'https://recruitment.ugc.ac.in/';

UPDATE public.government_job_sources
SET default_notice_category = CASE
      WHEN source_name ILIKE '%CTET%' THEN 'other_update'
      ELSE 'recruitment_notice'
    END,
    check_interval_minutes = 1440,
    updated_at = now()
WHERE source_name IN (
  'BPSC Official Notifications',
  'BSSC Notice Board',
  'CTET Public Notices',
  'SSC Official Notices',
  'UPSC Recruitment Advertisements'
);

-- Official education and entrance-examination sources requested for Phase 1.
INSERT INTO public.government_job_sources (
  source_name, organization, source_url, source_type, state,
  is_active, check_interval_minutes, default_notice_category
)
VALUES
  (
    'BCECEB – DCECE Polytechnic & ITI Admissions',
    'Bihar Combined Entrance Competitive Examination Board',
    'https://bceceboard.bihar.gov.in/DCECEIndex.php',
    'website', 'Bihar', true, 1440, 'admission'
  ),
  (
    'SCERT Bihar – NMMS & School-Level Admission Notices',
    'State Council of Educational Research and Training, Bihar',
    'https://scert.bihar.gov.in/',
    'website', 'Bihar', true, 1440, 'admission'
  ),
  (
    'Navodaya Vidyalaya Samiti – JNVST Admissions',
    'Navodaya Vidyalaya Samiti',
    'https://navodaya.gov.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'IBPS – Banking Recruitment & Examination Notices',
    'Institute of Banking Personnel Selection',
    'https://www.ibps.in/',
    'website', 'All India', true, 1440, 'recruitment_notice'
  ),
  (
    'SBI – Careers & Current Openings',
    'State Bank of India',
    'https://sbi.bank.in/web/careers/Current-openings',
    'website', 'All India', true, 1440, 'recruitment_notice'
  ),
  (
    'GATE 2027 – IIT Madras',
    'Indian Institute of Technology Madras',
    'https://gate2027.iitm.ac.in/notifications',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'IIT JAM 2027 – IIT Kharagpur',
    'Indian Institute of Technology Kharagpur',
    'https://jam.iitkgp.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'JEE Advanced 2027 – IIT Delhi',
    'Indian Institute of Technology Delhi',
    'https://jeeadv.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'CLAT 2027 – Consortium of National Law Universities',
    'Consortium of National Law Universities',
    'https://clat2027.consortiumofnlus.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'BSEB – D.El.Ed Joint Entrance & Admission Notices',
    'Bihar School Examination Board',
    'https://secondary.biharboardonline.com/',
    'website', 'Bihar', true, 1440, 'admission'
  ),
  (
    'JEST – Joint Entrance Screening Test',
    'Joint Entrance Screening Test',
    'https://www.jest.org.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'CAT – IIM Common Admission Test',
    'Indian Institutes of Management',
    'https://iimcat.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'Maharashtra CET Cell – State Entrance Examinations',
    'State Common Entrance Test Cell, Maharashtra',
    'https://cetcell.mahacet.org/Notices/',
    'website', 'Maharashtra', true, 1440, 'admission'
  ),
  (
    'WBJEE Board – State Entrance Examinations',
    'West Bengal Joint Entrance Examinations Board',
    'https://wbjeeb.nic.in/',
    'website', 'West Bengal', true, 1440, 'admission'
  ),
  (
    'ICAI – CA Foundation & Examination Announcements',
    'Institute of Chartered Accountants of India',
    'https://www.icai.org/post/announcements',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'ICSI – CSEET & Company Secretary Examination Updates',
    'Institute of Company Secretaries of India',
    'https://www.icsi.edu/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'NATA – Council of Architecture Entrance Examination',
    'Council of Architecture',
    'https://www.nata.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'BITSAT – BITS Pilani Admissions',
    'Birla Institute of Technology and Science, Pilani',
    'https://www.bitsadmission.com/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'VITEEE – VIT Admissions',
    'Vellore Institute of Technology',
    'https://viteee.vit.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'UCEED – IIT Bombay Design Admissions',
    'Indian Institute of Technology Bombay',
    'https://www.uceed.iitb.ac.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'AILET – National Law University Delhi',
    'National Law University Delhi',
    'https://nationallawuniversitydelhi.in/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'SLAT – Symbiosis Law Admissions',
    'Symbiosis International (Deemed University)',
    'https://www.set-test.org/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'NID DAT – National Institute of Design Admissions',
    'National Institute of Design',
    'https://admissions.nid.edu/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'IPMAT – IIM Indore Integrated Programme in Management',
    'Indian Institute of Management Indore',
    'https://www.iimidr.ac.in/academic-programmes/five-year-integrated-programme-in-management-ipm/',
    'website', 'All India', true, 1440, 'admission'
  ),
  (
    'KEA – Karnataka CET & State Admissions',
    'Karnataka Examinations Authority',
    'https://cetonline.karnataka.gov.in/kea/',
    'website', 'Karnataka', true, 1440, 'admission'
  )
ON CONFLICT (source_url) DO UPDATE
SET source_name = EXCLUDED.source_name,
    organization = EXCLUDED.organization,
    source_type = EXCLUDED.source_type,
    state = EXCLUDED.state,
    is_active = true,
    check_interval_minutes = EXCLUDED.check_interval_minutes,
    default_notice_category = EXCLUDED.default_notice_category,
    last_error = NULL,
    updated_at = now();

-- Only administrators may maintain the allow-listed source catalogue.
DROP POLICY IF EXISTS "Admins can insert government job sources"
  ON public.government_job_sources;
CREATE POLICY "Admins can insert government job sources"
  ON public.government_job_sources
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update government job sources"
  ON public.government_job_sources;
CREATE POLICY "Admins can update government job sources"
  ON public.government_job_sources
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can delete government job sources"
  ON public.government_job_sources;
CREATE POLICY "Admins can delete government job sources"
  ON public.government_job_sources
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );
