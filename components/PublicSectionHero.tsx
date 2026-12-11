'use client';

import type { ReactNode } from 'react';
import styles from './PublicSectionHero.module.css';

type Variant = 'courses' | 'mock-tests' | 'study-materials' | 'blogs' | 'current-affairs' | 'government-jobs';

type Props = {
  variant: Variant;
  eyebrow: string;
  title: string;
  accent?: string;
  description: string;
  features?: string[];
  children?: ReactNode;
};

function HeroArtwork({ variant }: { variant: Variant }) {
  return (
    <div className={styles.artwork} aria-hidden="true">
      <div className={styles.artGlow} />
      {variant === 'current-affairs' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="225" cy="252" rx="190" ry="14" fill="#062f55" opacity=".22" />
          <circle cx="355" cy="76" r="49" fill="#77d8cf" opacity=".9" />
          <path d="M355 27a49 49 0 0 1 0 98c-28 0-49-22-49-49s21-49 49-49Z" fill="none" stroke="#f5c85c" strokeWidth="7" />
          <path d="M355 35c-15 14-22 27-22 42s7 29 22 42M355 35c15 14 22 27 22 42s-7 29-22 42M310 76h90" fill="none" stroke="#fff" strokeWidth="2" opacity=".75" />
          <rect x="115" y="50" width="190" height="166" rx="13" fill="#e8f5ff" transform="rotate(-5 115 50)" />
          <rect x="130" y="42" width="190" height="166" rx="13" fill="#fff" stroke="#d6e7f5" strokeWidth="3" />
          <text x="151" y="75" fill="#103d69" fontSize="19" fontWeight="800">Current Affairs</text>
          <rect x="151" y="91" width="145" height="5" rx="2.5" fill="#9dc6eb" />
          <rect x="151" y="111" width="55" height="39" rx="5" fill="#58a8e9" />
          <circle cx="178" cy="130" r="12" fill="#dff6ff" opacity=".8" />
          <rect x="217" y="112" width="78" height="5" rx="2.5" fill="#b8cde3" />
          <rect x="217" y="124" width="67" height="5" rx="2.5" fill="#d1deeb" />
          <rect x="151" y="162" width="144" height="5" rx="2.5" fill="#b8cde3" />
          <rect x="151" y="175" width="126" height="5" rx="2.5" fill="#d1deeb" />
          <rect x="35" y="142" width="70" height="77" rx="9" fill="#f5fbff" stroke="#d9e8f5" strokeWidth="3" />
          <path d="M35 159h70" stroke="#ed6470" strokeWidth="12" />
          <path d="M51 177h9m13 0h9m13 0h1M51 193h9m13 0h9m13 0h1" stroke="#8db8d8" strokeWidth="5" strokeLinecap="round" />
          <rect x="274" y="218" width="120" height="12" rx="6" fill="#f7bd45" />
          <rect x="287" y="202" width="104" height="15" rx="6" fill="#2373b8" />
          <rect x="300" y="188" width="87" height="13" rx="6" fill="#fff" />
        </svg>
      )}
      {variant === 'blogs' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="230" cy="250" rx="190" ry="14" fill="#062f55" opacity=".22" />
          <rect x="115" y="54" width="245" height="153" rx="15" fill="#0c3b67" transform="rotate(-3 115 54)" />
          <rect x="126" y="43" width="230" height="151" rx="12" fill="#fff" stroke="#d9e9f4" strokeWidth="4" />
          <rect x="145" y="63" width="190" height="24" rx="5" fill="#e8f5ff" />
          <text x="159" y="80" fill="#123d68" fontSize="18" fontWeight="800">EduAxis Blogs</text>
          <rect x="146" y="101" width="73" height="57" rx="6" fill="#4d9fe6" />
          <path d="m151 151 22-25 14 14 10-10 17 18" fill="#c9e8ff" />
          <rect x="232" y="103" width="100" height="6" rx="3" fill="#b7cde4" />
          <rect x="232" y="118" width="88" height="6" rx="3" fill="#d2dfec" />
          <rect x="232" y="133" width="94" height="6" rx="3" fill="#d2dfec" />
          <rect x="146" y="170" width="184" height="6" rx="3" fill="#d2dfec" />
          <path d="M104 210h270l-24 18H130z" fill="#b8d8ed" />
          <rect x="45" y="195" width="85" height="17" rx="7" fill="#f4bd45" />
          <rect x="55" y="176" width="82" height="17" rx="7" fill="#2e86c8" />
          <rect x="68" y="157" width="70" height="17" rx="7" fill="#fff" />
          <path d="M78 145c-14-23-10-39 8-47 8 19 5 34-8 47Zm7 0c0-27 12-42 32-42 0 22-11 37-32 42Zm-9-1c-23-5-32-18-27-38 19 5 28 18 27 38Z" fill="#52c69a" />
          <rect x="375" y="145" width="9" height="71" rx="4" fill="#f5c54d" transform="rotate(22 375 145)" />
          <path d="m374 142 12 4-9-18z" fill="#f18b55" />
        </svg>
      )}
      {variant === 'study-materials' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="220" cy="250" rx="185" ry="14" fill="#062f55" opacity=".22" />
          <rect x="190" y="73" width="195" height="137" rx="13" fill="#0b3b69" transform="rotate(2 190 73)" />
          <rect x="202" y="62" width="180" height="133" rx="11" fill="#d9edff" />
          <rect x="214" y="76" width="157" height="104" rx="5" fill="#fff" />
          <rect x="228" y="92" width="120" height="6" rx="3" fill="#b5cde5" />
          <rect x="228" y="108" width="104" height="6" rx="3" fill="#d2dfec" />
          <rect x="228" y="124" width="118" height="6" rx="3" fill="#d2dfec" />
          <path d="M220 211h155l22 15H200z" fill="#b7d9ec" />
          <path d="M108 45h100l25 25v145H108z" fill="#fff" stroke="#d8e8f4" strokeWidth="4" />
          <path d="M208 45v27h25" fill="#dceeff" />
          <rect x="126" y="96" width="62" height="30" rx="5" fill="#ed6262" />
          <text x="136" y="117" fill="#fff" fontSize="17" fontWeight="900">PDF</text>
          <rect x="126" y="144" width="75" height="6" rx="3" fill="#b7cde4" />
          <rect x="126" y="159" width="66" height="6" rx="3" fill="#d2dfec" />
          <circle cx="330" cy="190" r="33" fill="#079b8e" stroke="#fff" strokeWidth="7" />
          <path d="M330 169v34m-13-13 13 13 13-13" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="48" y="213" width="113" height="16" rx="7" fill="#f2b941" />
          <rect x="60" y="194" width="101" height="16" rx="7" fill="#2685c7" />
          <path d="M68 190c-8-20-2-34 16-42 10 18 5 33-16 42Zm7-2c1-22 13-34 32-34 0 19-11 31-32 34Z" fill="#48bd8e" />
        </svg>
      )}
      {variant === 'courses' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="220" cy="250" rx="185" ry="14" fill="#062f55" opacity=".22" />
          <rect x="110" y="193" width="225" height="17" rx="8" fill="#f1bd43" />
          <rect x="122" y="173" width="208" height="17" rx="8" fill="#2986c8" />
          <rect x="137" y="153" width="185" height="17" rx="8" fill="#fff" />
          <rect x="165" y="46" width="220" height="151" rx="14" fill="#0c3b68" transform="rotate(2 165 46)" />
          <rect x="178" y="40" width="200" height="145" rx="11" fill="#e6f4ff" />
          <rect x="191" y="54" width="174" height="117" rx="6" fill="#fff" />
          <rect x="210" y="75" width="76" height="51" rx="7" fill="#4b9de5" />
          <path d="m240 87 25 14-25 14z" fill="#fff" />
          <circle cx="322" cy="83" r="8" fill="#3fbd8b" />
          <path d="m318 83 3 3 6-7" stroke="#fff" strokeWidth="2.5" fill="none" />
          <rect x="300" y="100" width="52" height="5" rx="2" fill="#c1d4e8" />
          <circle cx="322" cy="122" r="8" fill="#3fbd8b" />
          <path d="m318 122 3 3 6-7" stroke="#fff" strokeWidth="2.5" fill="none" />
          <rect x="300" y="139" width="52" height="5" rx="2" fill="#c1d4e8" />
          <path d="M167 44 218 8l53 36-53 34z" fill="#142f72" />
          <path d="M218 44v48" stroke="#f2c14b" strokeWidth="4" />
          <path d="M218 91c-10 13-10 22 0 29 10-7 10-16 0-29Z" fill="#f2c14b" />
          <path d="M392 175c-20-29-16-49 12-62 13 24 9 45-12 62Zm8-3c2-32 19-49 47-46-2 27-18 43-47 46Z" fill="#52c89a" />
        </svg>
      )}
      {variant === 'mock-tests' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="225" cy="250" rx="185" ry="14" fill="#062f55" opacity=".22" />
          <rect x="110" y="70" width="245" height="150" rx="14" fill="#0b3b69" transform="rotate(-2 110 70)" />
          <rect x="124" y="57" width="225" height="149" rx="12" fill="#fff" stroke="#d8e8f4" strokeWidth="4" />
          <rect x="145" y="82" width="184" height="95" rx="8" fill="#eef7ff" />
          {[0,1,2].map((n) => <g key={n}><rect x="163" y={99+n*24} width="16" height="16" rx="4" fill="#21b58a"/><path d={`m167 ${107+n*24} 4 4 7-9`} stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" /><rect x="190" y={103+n*24} width={n===1?105:124} height="6" rx="3" fill="#b8cde3" /></g>)}
          <circle cx="349" cy="172" r="48" fill="#fff" stroke="#f3bd45" strokeWidth="10" />
          <circle cx="349" cy="172" r="34" fill="#eaf5ff" />
          <path d="M349 149v24l18 11" stroke="#174c7a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M184 49 230 17l46 32-46 31z" fill="#183a83" />
          <path d="M230 49v46" stroke="#f3c34d" strokeWidth="4" />
          <path d="M230 94c-10 13-10 21 0 28 10-7 10-15 0-28Z" fill="#f3c34d" />
          <rect x="43" y="215" width="102" height="16" rx="7" fill="#f1bd43" />
          <rect x="53" y="196" width="97" height="16" rx="7" fill="#2986c8" />
          <rect x="64" y="177" width="87" height="16" rx="7" fill="#fff" />
        </svg>
      )}
      {variant === 'government-jobs' && (
        <svg viewBox="0 0 440 280" className={styles.illustration}>
          <ellipse cx="222" cy="250" rx="185" ry="14" fill="#062f55" opacity=".22" />
          <rect x="115" y="54" width="205" height="172" rx="13" fill="#fff" stroke="#d8e8f4" strokeWidth="4" transform="rotate(2 115 54)" />
          <rect x="139" y="78" width="155" height="32" rx="5" fill="#e9f4ff" />
          <text x="154" y="99" fill="#123d68" fontSize="17" fontWeight="800">Government Jobs</text>
          <g fill="#20b58a"><circle cx="154" cy="133" r="9"/><circle cx="154" cy="165" r="9"/><circle cx="154" cy="197" r="9"/></g>
          <g stroke="#fff" strokeWidth="2.5" fill="none"><path d="m150 133 3 3 6-7m-9 36 3 3 6-7m-9 36 3 3 6-7"/></g>
          <g fill="#b8cde3"><rect x="175" y="129" width="105" height="6" rx="3"/><rect x="175" y="161" width="92" height="6" rx="3"/><rect x="175" y="193" width="105" height="6" rx="3"/></g>
          <circle cx="324" cy="167" r="54" fill="none" stroke="#f3bd45" strokeWidth="13" />
          <path d="m363 207 42 43" stroke="#f3bd45" strokeWidth="17" strokeLinecap="round" />
          <rect x="42" y="211" width="104" height="16" rx="7" fill="#f1bd43" />
          <rect x="52" y="192" width="97" height="16" rx="7" fill="#2986c8" />
          <rect x="64" y="173" width="86" height="16" rx="7" fill="#fff" />
          <path d="M73 159c-8-20-2-35 17-43 10 19 5 34-17 43Zm7-2c1-22 14-35 33-34 0 20-11 32-33 34Z" fill="#4bc493" />
        </svg>
      )}
    </div>
  );
}

export default function PublicSectionHero({
  variant,
  eyebrow,
  title,
  accent,
  description,
  features = [],
  children,
}: Props) {
  return (
    <section className={styles.hero} data-variant={variant}>
      <div className={styles.inner}>
        <div className={styles.copy}>
          <div className={styles.eyebrow}>{eyebrow}</div>
          <h1>{title}{accent ? <> <span>{accent}</span></> : null}</h1>
          <div className={styles.rule} />
          <p>{description}</p>
          {features.length > 0 && (
            <div className={styles.features}>
              {features.map((feature) => <span key={feature}>{feature}</span>)}
            </div>
          )}
          {children ? <div className={styles.controls}>{children}</div> : null}
        </div>
        <HeroArtwork variant={variant} />
      </div>
    </section>
  );
}
