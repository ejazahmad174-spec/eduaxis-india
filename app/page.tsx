
"use client";
import './home.css';
import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabase';
const examCategories = [
  {
    name: "BPSC TRE",
    detail: "Bihar teacher recruitment",
    authority: "Bihar Public Service Commission",
    logo: "https://www.jobyaari.com/public/notification/organisation_logo/Bihar%20Public%20Service%20Commission%20%28BPSC%29.png",
  },
  {
    name: "CTET",
    detail: "Central teacher eligibility",
    authority: "Central Board of Secondary Education",
    logo: "https://akm-img-a-in.tosshub.com/indiatoday/images/story/201501/cbse-logo_650_010915114139.jpg?VersionId=iqYgwltD4gqPhE13hiEs8ijCpp1FtjgU&size=690%3A388",
  },
  {
    name: "Bihar STET",
    detail: "State teacher eligibility",
    authority: "Bihar School Examination Board",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
  {
    name: "UGC NET",
    detail: "Assistant professor & JRF",
    authority: "University Grants Commission · NTA",
    logo: "https://img.mathrubhumi.com/view/acePublic/alias/contentid/1r4mbzqrx4pwya9tdl5/1/nta-logo.jpeg?f=16%3A9&q=0.75&w=1200",
  },
  {
    name: "SSC",
    detail: "Staff selection examinations",
    authority: "Staff Selection Commission",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Staff_Selection_Commission_Logo.jpg",
  },
  {
    name: "UPSC",
    detail: "Civil services preparation",
    authority: "Union Public Service Commission",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Union_Public_Service_Commission_Logo.png",
  },
];

const mockTests = [
  {
    name: "BPSC TRE",
    detail: "Teacher recruitment examination",
    authority: "Bihar Public Service Commission",
    logo: "https://www.jobyaari.com/public/notification/organisation_logo/Bihar%20Public%20Service%20Commission%20%28BPSC%29.png",
  },
  {
    name: "CTET",
    detail: "Paper I and Paper II preparation",
    authority: "Central Board of Secondary Education",
    logo: "https://akm-img-a-in.tosshub.com/indiatoday/images/story/201501/cbse-logo_650_010915114139.jpg?VersionId=iqYgwltD4gqPhE13hiEs8ijCpp1FtjgU&size=690%3A388",
  },
  {
    name: "UGC NET",
    detail: "Paper I and subject preparation",
    authority: "University Grants Commission · NTA",
    logo: "https://img.mathrubhumi.com/view/acePublic/alias/contentid/1r4mbzqrx4pwya9tdl5/1/nta-logo.jpeg?f=16%3A9&q=0.75&w=1200",
  },
  {
    name: "Bihar SLET",
    detail: "School Librarian Eligibility Test",
    authority: "Bihar School Examination Board, Patna",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
  {
    name: "Class X",
    detail: "Bihar Board Class X examination",
    authority: "Bihar School Examination Board, Patna",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
  {
    name: "Commerce – Class XII",
    detail: "Bihar Board Class XII Commerce stream",
    authority: "Bihar School Examination Board, Patna",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
  {
    name: "Science – Class XII",
    detail: "Bihar Board Class XII Science stream",
    authority: "Bihar School Examination Board, Patna",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
  {
    name: "Arts – Class XII",
    detail: "Bihar Board Class XII Arts stream",
    authority: "Bihar School Examination Board, Patna",
    logo: "https://img.collegedunia.com/public/college_data/images/logos/BSEB_LOGO.png",
  },
];

const services = [
  {
    icon: "📚",
    title: "Study Materials",
    description: "Explore notes, PDFs, subject resources and exam-focused learning materials.",
    href: "/study-materials",
    link: "Explore materials",
  },
  {
    icon: "🧪",
    title: "Mock Tests",
    description: "Practise with examination-based tests and evaluate your preparation.",
    href: "/mock-tests",
    link: "Explore mock tests",
  },
  {
    icon: "🎓",
    title: "Online Courses",
    description: "Discover structured courses for academic and competitive examinations.",
    href: "/courses",
    link: "Explore courses",
  },
  {
    icon: "💼",
    title: "Government Jobs",
    description: "Find recruitment notifications, eligibility details and important dates.",
    href: "/government-jobs",
    link: "View latest jobs",
  },
];

const jobCategories = [
  { name: "Latest Jobs", detail: "Recruitment notifications", icon: "💼" },
  { name: "Admit Cards", detail: "Examination hall tickets", icon: "🎫" },
  { name: "Results", detail: "Examination results and merit lists", icon: "🏆" },
  { name: "Admissions", detail: "Admission and application updates", icon: "🎓" },
];

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [currentAffairsSummary, setCurrentAffairsSummary] = useState({
    national: 0,
    international: 0,
    education: 0,
    bihar: 0,
    total: 0,
    updatedAt: "",
  });

  useEffect(() => {
    let active = true;
    async function checkStudentSession() {
      if (!supabase) return;
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user || authData.user.is_anonymous || !active) return;
      const { data } = await supabase.from('profiles').select('full_name').eq('id', authData.user.id).maybeSingle();
      if (!active) return;
      const name = data?.full_name || authData.user.user_metadata?.full_name || authData.user.email?.split('@')[0] || 'Student';
      setStudentName(String(name).trim().split(/\s+/)[0] || 'Student');
    }
    checkStudentSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCurrentAffairsSummary() {
      if (!supabase) return;

      const { data, error } = await supabase
        .from("current_affairs_items")
        .select("category,original_published_at,approved_at")
        .eq("status", "published")
        .order("original_published_at", { ascending: false })
        .limit(100);

      if (!active || error) return;

      const summary = {
        national: 0,
        international: 0,
        education: 0,
        bihar: 0,
        total: (data || []).length,
        updatedAt: "",
      };

      let newest = 0;
      (data || []).forEach((item) => {
        if (item.category === "education") summary.education += 1;
        else if (item.category === "international") summary.international += 1;
        else if (item.category === "bihar") summary.bihar += 1;
        else summary.national += 1;

        const timestamp = new Date(item.approved_at || item.original_published_at || "").getTime();
        if (Number.isFinite(timestamp) && timestamp > newest) newest = timestamp;
      });

      if (newest) {
        summary.updatedAt = new Date(newest).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        });
      }

      setCurrentAffairsSummary(summary);
    }

    loadCurrentAffairsSummary();
    return () => { active = false; };
  }, []);

  return (
    <main className="ea-home">
   
      <div className="ea-top">
        <div className="ea-wrap ea-top-inner">
          <span>Learn. Prepare. Progress. — Your learning journey starts here.</span>
          <span>Learning opportunities across India · Bihar focus</span>
        </div>
      </div>

      <header className="ea-nav">
        <div className="ea-wrap ea-nav-inner">
          <a href="/" className="ea-brand">
            <span className="ea-brand-mark">E</span>
            <span>EduAxis India<small>LEARN. PREPARE. PROGRESS.</small></span>
          </a>
          <button
            type="button"
            className="ea-mobile-menu-toggle"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="ea-mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span></span><span></span><span></span>
          </button>
          <div id="ea-mobile-navigation" className={`ea-mobile-panel ${mobileMenuOpen ? "is-open" : ""}`}>
            <nav className="ea-nav-links" aria-label="Main navigation">
              <a href="/" onClick={() => setMobileMenuOpen(false)}>Home</a>
              <a href="/courses" onClick={() => setMobileMenuOpen(false)}>Courses</a>
              <a href="/mock-tests" onClick={() => setMobileMenuOpen(false)}>Mock Tests</a>
              <a href="/study-materials" onClick={() => setMobileMenuOpen(false)}>Study Materials</a>
              <a href="/career-updates" onClick={() => setMobileMenuOpen(false)}>Government Jobs & Updates</a>
              <a href="/blogs" onClick={() => setMobileMenuOpen(false)}>Blogs</a>
              <a href="/current-affairs" onClick={() => setMobileMenuOpen(false)}>Current Affairs</a>
            </nav>
            <div className="ea-nav-actions">
              <div className="ea-header-social" aria-label="Connect with EduAxis India">
                <a className="ea-header-social-whatsapp" href="https://whatsapp.com/channel/0029Vb9hfdC9Gv7TbpnRxM3g" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India WhatsApp Channel">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.34.15 11.92c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.76 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.49-8.43ZM12.08 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.87 9.87 0 0 1-1.52-5.27c0-5.46 4.45-9.9 9.91-9.9a9.84 9.84 0 0 1 7.01 2.9 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.45 9.9-9.92 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
                </a>
                <a className="ea-header-social-facebook" href="https://www.facebook.com/eduaxisindia/" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14c-.3-.04-1.33-.14-2.53-.14-2.5 0-4.2 1.52-4.2 4.31V9.6H7.25v3.2h2.82V21h3.43Z"/></svg>
                </a>
                <a className="ea-header-social-telegram" href="https://t.me/eduaxisindia" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Telegram">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.7 2.4 18.4 21c-.25 1.31-.95 1.64-1.93 1.02l-5.34-3.94-2.58 2.48c-.29.29-.53.53-1.08.53l.38-5.43 9.88-8.93c.43-.38-.1-.6-.67-.22L4.85 14.3.1 12.81c-1.03-.32-1.05-1.03.22-1.53L20.1 3.65c.92-.34 1.73.22 1.6 1.25Z"/></svg>
                </a>
                <a className="ea-header-social-instagram" href="https://www.instagram.com/eduaxisindiateam/" target="_blank" rel="noopener noreferrer" aria-label="EduAxis India Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2.2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="2.2"/><circle cx="17.7" cy="6.5" r="1.25" fill="currentColor"/></svg>
                </a>
              </div>
              {studentName ? <a className="ea-login" href="/student/dashboard" onClick={() => setMobileMenuOpen(false)}>Hi, {studentName} · Dashboard</a> : <a className="ea-login" href="/student/login" onClick={() => setMobileMenuOpen(false)}>Student Login</a>}
            </div>
          </div>
        </div>
      </header>

      <section className="ea-hero">
        <div className="ea-wrap ea-hero-grid">
          <div>
            <div className="ea-eyebrow">Your learning · Your preparation · Your future</div>
            <h1>Your destination for <span>learning, preparation</span> and career growth.</h1>
            <p className="ea-hero-copy">
              Explore mock tests, previous-year questions, online courses,
              study materials and the latest government job opportunities.
              Everything you need to take your next step with confidence.
            </p>
            <div className="ea-hero-actions">
              <a className="ea-button" href="/mock-tests">Explore Mock Tests →</a>
              <a className="ea-button ea-button-outline" href="/government-jobs">Latest Government Jobs</a>
            </div>
            <div className="ea-hero-points">
              <span>✓ Free learning previews</span>
              <span>✓ Exam-focused resources</span>
              <span>✓ Academic and career updates</span>
            </div>
          </div>
          <a className="ea-hero-art ea-current-affairs-board" href="/current-affairs" aria-label="Explore EduAxis Daily Current Affairs">
            <div className="ea-art-head">
              <div>
                <span className="ea-showcase-kicker">EDUAXIS INDIA · DAILY KNOWLEDGE UPDATE</span>
                <strong>Daily Current Affairs</strong>
              </div>
              <span className="ea-art-label">DAILY UPDATE</span>
            </div>
            <div className="ea-affairs-date">National · International · Education · Bihar · {currentAffairsSummary.total} verified updates</div>
            <div className="ea-affairs-grid">
              <div className="ea-affairs-tile"><span>▤</span><b>National Affairs</b><small>{currentAffairsSummary.national ? currentAffairsSummary.national + " verified updates · " : ""}Government, policies and important decisions</small></div>
              <div className="ea-affairs-tile"><span>◎</span><b>International Affairs</b><small>{currentAffairsSummary.international ? currentAffairsSummary.international + " verified updates · " : ""}World events and global developments</small></div>
              <div className="ea-affairs-tile"><span>⌂</span><b>Education & Exams</b><small>{currentAffairsSummary.education ? currentAffairsSummary.education + " verified updates · " : ""}Education policies, examinations and schemes</small></div>
              <div className="ea-affairs-tile"><span>⌖</span><b>Bihar Special</b><small>{currentAffairsSummary.bihar ? currentAffairsSummary.bihar + " verified updates · " : ""}State government and regional developments</small></div>
            </div>
            <div className="ea-affairs-bottom">
              <span><b>Daily updates</b><small>{currentAffairsSummary.total ? currentAffairsSummary.total + " published · " + (currentAffairsSummary.updatedAt ? "Updated " + currentAffairsSummary.updatedAt : "Recently reviewed") : "Updates are collected daily and reviewed before publication"}</small></span>
              <span className="ea-affairs-read">Explore updates →</span>
            </div>
          </a>
        </div>
      </section>



      <section className="ea-section">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Find your examination</div>
              <h2>Explore popular exam categories</h2>
              <p className="ea-section-intro">Discover preparation resources for important academic and competitive examinations.</p>
            </div>
            <a className="ea-text-link" href="/mock-tests">Explore preparation →</a>
          </div>
          <div className="ea-category-grid">
            {examCategories.map((exam) => (
              <a className="ea-category" href="/mock-tests" key={exam.name}>
                <div className="ea-category-logo">
                  <img src={exam.logo} alt={`${exam.authority} emblem`} loading="lazy" />
                </div>
                <b>{exam.name}</b>
                <small>{exam.detail}</small>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="ea-section ea-muted-section ea-mock-test-section">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Practise · Evaluate · Improve</div>
              <h2>Popular Mock Test Series</h2>
              <p className="ea-section-intro">Explore examination-wise practice opportunities and available test series.</p>
            </div>
            <a className="ea-text-link" href="/mock-tests">View all mock tests →</a>
          </div>
          <div className="ea-mock-test-grid">
            {mockTests.map((test) => (
              <a className="ea-card ea-test-series-card" href="/mock-tests" key={test.name}>
                <div className="ea-test-series-identity">
                  <div className="ea-test-series-logo">
                    <img src={test.logo} alt={`${test.authority} emblem`} loading="lazy" />
                  </div>
                  <span className="ea-test-series-authority">{test.authority}</span>
                </div>
                <h3>{test.name} Mock Tests</h3>
                <p>{test.detail}. Explore available practice and test-series options.</p>
                <span className="ea-card-link">Explore test series →</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="ea-section">
        <div className="ea-wrap">
          <div className="ea-pyq-panel">
            <div>
              <div className="ea-eyebrow">Learn from previous examinations</div>
              <h2>Examination Preparation Resources</h2>
              <p className="ea-section-intro">
                Explore organised preparation resources for school and board exams, competitive examinations, entrance tests and model questions.
              </p>
              <div className="ea-hero-actions">
                <a className="ea-button ea-button-dark" href="/study-materials">Explore Study Materials →</a>
              </div>
            </div>
            <div className="ea-pyq-list">
              <div className="ea-pyq-item"><span className="ea-pyq-number">01</span><span>School &amp; Board Examinations</span></div>
              <div className="ea-pyq-item"><span className="ea-pyq-number">02</span><span>Competitive Examinations</span></div>
              <div className="ea-pyq-item"><span className="ea-pyq-number">03</span><span>Entrance Examinations</span></div>
              <div className="ea-pyq-item"><span className="ea-pyq-number">04</span><span>Model Questions</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="ea-section ea-muted-section ea-featured-courses-section">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Structured learning</div>
              <h2>Featured Online Courses</h2>
              <p className="ea-section-intro">Explore academic and competitive-examination courses from EduAxis India.</p>
            </div>
            <a className="ea-text-link" href="/courses">View all courses →</a>
          </div>
          <div className="ea-featured-courses-grid">
            <a className="ea-card ea-course-card" href="/courses">
              <div className="ea-course-card-top"><div className="ea-card-icon">📒</div><span>SUBJECT LEARNING</span></div>
              <h3>Commerce Courses</h3>
              <p>Explore Accountancy, Business Studies and Economics learning opportunities.</p>
              <span className="ea-card-link">Explore courses →</span>
            </a>
            <a className="ea-card ea-course-card" href="/courses">
              <div className="ea-course-card-top"><div className="ea-card-icon">🏫</div><span>SCHOOL LEARNING</span></div>
              <h3>School Education</h3>
              <p>Discover class-wise academic courses and structured learning resources.</p>
              <span className="ea-card-link">Explore courses →</span>
            </a>
            <a className="ea-card ea-course-card" href="/courses">
              <div className="ea-course-card-top"><div className="ea-card-icon">🎯</div><span>EXAM PREPARATION</span></div>
              <h3>Competitive Exams</h3>
              <p>Explore preparation programmes for competitive examinations.</p>
              <span className="ea-card-link">Explore courses →</span>
            </a>
            <a className="ea-card ea-course-card" href="/courses">
              <div className="ea-course-card-top"><div className="ea-card-icon">💡</div><span>CAREER SKILLS</span></div>
              <h3>Skill Development</h3>
              <p>Discover practical learning and career-oriented skill development.</p>
              <span className="ea-card-link">Explore courses →</span>
            </a>
          </div>
        </div>
      </section>

      <section className="ea-section">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Learn at your own pace</div>
              <h2>Explore Learning Resources</h2>
              <p className="ea-section-intro">Start with available free resources and discover additional learning materials.</p>
            </div>
            <a className="ea-text-link" href="/study-materials">Browse materials →</a>
          </div>
          <div className="ea-resource-grid">
            {services.slice(0, 3).map((service) => (
              <a className="ea-card ea-resource-card" href={service.href} key={service.title}>
                <div className="ea-resource-card-top">
                  <div className="ea-card-icon">{service.icon}</div>
                  <span>LEARNING RESOURCE</span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <span className="ea-card-link">{service.link} →</span>
              </a>
            ))}
            <a className="ea-card ea-resource-card" href="/blogs">
              <div className="ea-resource-card-top">
                <div className="ea-card-icon">📰</div>
                <span>KNOWLEDGE & INSIGHTS</span>
              </div>
              <h3>Educational Blogs</h3>
              <p>Read educational articles, career guidance and important academic updates.</p>
              <span className="ea-card-link">Read articles →</span>
            </a>
          </div>
        </div>
      </section>

      <section className="ea-section ea-muted-section" id="government-jobs">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Stay informed · Plan ahead</div>
              <h2>Government Jobs & Recruitment Updates</h2>
              <p className="ea-section-intro">
                Explore Central and State Government recruitment information,
                teaching vacancies, examination notices and important updates.
                This section is open to all visitors.
              </p>
            </div>
            <a className="ea-text-link" href="/government-jobs">View all updates →</a>
          </div>
          <div className="ea-job-grid">
            {jobCategories.map((category) => (
              <a className="ea-job-card" href="/government-jobs" key={category.name}>
                <div className="ea-job-card-top">
                  <div className="ea-card-icon">{category.icon}</div>
                  <span>GOVERNMENT UPDATES</span>
                </div>
                <b>{category.name}</b>
                <small>{category.detail}</small>
                <span className="ea-job-card-link">Explore updates →</span>
              </a>
            ))}
          </div>
          <div className="ea-jobs-banner">
            <div>
              <b>Looking for your next opportunity?</b>
              <p>Browse recruitment information, eligibility details and official application links.</p>
            </div>
            <a className="ea-button" href="/government-jobs">Explore Government Jobs →</a>
          </div>
        </div>
      </section>

      <section className="ea-section ea-blog-feature-section" id="educational-blogs">
        <div className="ea-wrap">
          <div className="ea-blog-feature">
            <div className="ea-blog-feature-copy">
              <div className="ea-eyebrow">Knowledge · Guidance · Growth</div>
              <h2>Stay informed with EduAxis India</h2>
              <p>Read educational articles, academic updates, career guidance and useful information for students, teachers and lifelong learners.</p>
              <a className="ea-blog-feature-button" href="/blogs">Explore Educational Blogs →</a>
            </div>
            <div className="ea-blog-feature-side" aria-hidden="true">
              <span className="ea-blog-feature-icon">✦</span>
              <strong>Ideas that inform.<br/>Knowledge that empowers.</strong>
              <span>EDUCATION · CAREER · GUIDANCE</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ea-section ea-social-section" id="community">
        <div className="ea-wrap">
          <div className="ea-section-heading">
            <div>
              <div className="ea-eyebrow">Stay connected · Learn together</div>
              <h2>Connect with Our Social Media Community</h2>
              <p className="ea-section-intro">Follow EduAxis India for daily updates, learning content, community news and important announcements.</p>
            </div>
          </div>
          <div className="ea-social-grid">
            <a className="ea-social-card ea-social-whatsapp" href="https://whatsapp.com/channel/0029Vb9hfdC9Gv7TbpnRxM3g" target="_blank" rel="noopener noreferrer">
              <div className="ea-social-card-top"><span className="ea-social-icon">W</span><span className="ea-social-kicker">SOCIAL COMMUNITY</span></div>
              <h3>WhatsApp Channel</h3>
              <p>Daily updates and important announcements</p>
              <span className="ea-social-link">Follow Channel →</span>
            </a>
            <a className="ea-social-card ea-social-telegram" href="https://t.me/eduaxisindia" target="_blank" rel="noopener noreferrer">
              <div className="ea-social-card-top"><span className="ea-social-icon">➤</span><span className="ea-social-kicker">SOCIAL COMMUNITY</span></div>
              <h3>Telegram</h3>
              <p>Education, examination and career updates</p>
              <span className="ea-social-link">Join Channel →</span>
            </a>
            <a className="ea-social-card ea-social-instagram" href="https://www.instagram.com/eduaxisindiateam/" target="_blank" rel="noopener noreferrer">
              <div className="ea-social-card-top"><span className="ea-social-icon">◎</span><span className="ea-social-kicker">SOCIAL COMMUNITY</span></div>
              <h3>Instagram</h3>
              <p>Reels, learning content and visual updates</p>
              <span className="ea-social-link">Follow Us →</span>
            </a>
            <a className="ea-social-card ea-social-facebook" href="https://www.facebook.com/eduaxisindia/" target="_blank" rel="noopener noreferrer">
              <div className="ea-social-card-top"><span className="ea-social-icon">f</span><span className="ea-social-kicker">SOCIAL COMMUNITY</span></div>
              <h3>Facebook</h3>
              <p>Community updates and announcements</p>
              <span className="ea-social-link">Visit Page →</span>
            </a>
          </div>
        </div>
      </section>

      <section className="ea-contact-section" id="contact">
        <div className="ea-wrap ea-contact-grid">
          <div className="ea-contact-copy">
            <div className="ea-eyebrow">We are here to help</div>
            <h2>We'd Love to Hear From You</h2>
            <p>
              Have a question, suggestion or feedback? Contact the EduAxis India
              team. Your thoughts help us make learning better.
            </p>
            <div className="ea-contact-email">
              <span>Official Contact Email</span>
              <a href="mailto:eduaxisindiateam@gmail.com">
                eduaxisindiateam@gmail.com
              </a>
            </div>
          </div>

          <form
            className="ea-feedback-form"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const data = new FormData(form);
              setFeedbackStatus("");
              setFeedbackSubmitting(true);

              try {
                const response = await fetch("/api/feedback", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: data.get("name"),
                    email: data.get("email"),
                    subject: data.get("subject"),
                    message: data.get("message"),
                  }),
                });

                const result = await response.json();
                if (!response.ok) {
                  throw new Error(result.error || "Your feedback could not be submitted.");
                }

                form.reset();
                setFeedbackStatus("success: Thank you! Your feedback has been submitted successfully.");
              } catch (error) {
                setFeedbackStatus(
                  `error: ${error instanceof Error ? error.message : "Something went wrong. Please try again."}`
                );
              } finally {
                setFeedbackSubmitting(false);
              }
            }}
          >
            <h3>Send Us a Message</h3>

            <div className="ea-feedback-row">
              <div className="ea-feedback-field">
                <label htmlFor="ea-feedback-name">Your Name</label>
                <input
                  id="ea-feedback-name"
                  name="name"
                  type="text"
                  placeholder="Enter your name"
                  required
                />
              </div>
              <div className="ea-feedback-field">
                <label htmlFor="ea-feedback-email">Email Address</label>
                <input
                  id="ea-feedback-email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div className="ea-feedback-field">
              <label htmlFor="ea-feedback-subject">Subject</label>
              <select id="ea-feedback-subject" name="subject" required defaultValue="">
                <option value="" disabled>Select a subject</option>
                <option value="General Enquiry">General Enquiry</option>
                <option value="Online Courses">Online Courses</option>
                <option value="Mock Tests">Mock Tests</option>
                <option value="Study Materials">Study Materials</option>
                <option value="Government Jobs">Government Jobs</option>
                <option value="Website Feedback">Website Feedback</option>
                <option value="Technical Support">Technical Support</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="ea-feedback-field">
              <label htmlFor="ea-feedback-message">Message</label>
              <textarea
                id="ea-feedback-message"
                name="message"
                rows={5}
                placeholder="Write your message or feedback..."
                required
              />
            </div>

            <button type="submit" className="ea-feedback-submit" disabled={feedbackSubmitting}>
              {feedbackSubmitting ? "Submitting..." : "Submit Feedback →"}
            </button>
            {feedbackStatus && (
              <p
                role="status"
                aria-live="polite"
                style={{
                  marginTop: 14,
                  fontSize: 13,
                  fontWeight: 600,
                  color: feedbackStatus.startsWith("success:") ? "#087d55" : "#b42318",
                }}
              >
                {feedbackStatus.replace(/^(success|error): /, "")}
              </p>
            )}
            <p className="ea-feedback-note">
              Your message is submitted securely to the EduAxis India team. No login is required.
            </p>
          </form>
        </div>
      </section>

      <footer className="ea-footer">
        <div className="ea-wrap">
          <div className="ea-footer-grid">
            <div className="ea-footer-brand">
              <div className="ea-footer-kicker">LEARN · PREPARE · PROGRESS</div>
              <a href="/" className="ea-brand" style={{ color: "#fff" }}>
                <span className="ea-brand-mark">E</span>
                <span>EduAxis India<small style={{ color: "#aabac4" }}>LEARN. PREPARE. PROGRESS.</small></span>
              </a>
              <p>Empowering learners with knowledge, examination preparation and career opportunities through accessible educational resources.</p>
              <a className="ea-footer-email" href="mailto:eduaxisindiateam@gmail.com">eduaxisindiateam@gmail.com</a>
            </div>
            <div>
              <h3>Learning</h3>
              <a href="/courses">Online Courses</a>
              <a href="/study-materials">Study Materials</a>
              <a href="/mock-tests">Mock Tests</a>
            </div>
            <div>
              <h3>Information</h3>
              <a href="/about">About Us</a>
              <a href="/government-jobs">Government Jobs</a>
              <a href="/blogs">Educational Blogs</a>
              <a href="/current-affairs">Current Affairs</a>
            </div>
            <div>
              <h3>Student Area</h3>
              <a href="/student/login">Student Login</a>
              <a href="/student/register">Create Account</a>
              <a href="/student/dashboard">My Dashboard</a>
            </div>
            <div>
              <h3>Policies & Support</h3>
              <a href="/privacy-policy">Privacy Policy</a>
              <a href="/terms-and-conditions">Terms & Conditions</a>
              <a href="/contact">Contact Us</a>
            </div>
            <div className="ea-footer-social">
              <h3>Connect With Us</h3>
              <a href="https://whatsapp.com/channel/0029Vb9hfdC9Gv7TbpnRxM3g" target="_blank" rel="noopener noreferrer">WhatsApp Channel</a>
              <a href="https://t.me/eduaxisindia" target="_blank" rel="noopener noreferrer">Telegram</a>
              <a href="https://www.instagram.com/eduaxisindiateam/" target="_blank" rel="noopener noreferrer">Instagram</a>
              <a href="https://www.facebook.com/eduaxisindia/" target="_blank" rel="noopener noreferrer">Facebook</a>
            </div>
          </div>
          <div className="ea-footer-bottom">
            <span>© {new Date().getFullYear()} EduAxis India. All rights reserved.</span>
            <span>Learn. Prepare. Progress.</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
