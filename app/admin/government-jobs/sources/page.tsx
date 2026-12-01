'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import '../admin.css';
import AdminSidebar from '@/components/admin/AdminSidebar';

type NoticeCategory =
  | 'government_job'
  | 'recruitment_notice'
  | 'admit_card'
  | 'result_answer_key'
  | 'syllabus'
  | 'admission'
  | 'other_update';

type Source = {
  id: string;
  source_name: string;
  organization: string | null;
  source_url: string;
  source_type: string;
  state: string | null;
  is_active: boolean;
  check_interval_minutes: number;
  default_notice_category: NoticeCategory;
  last_checked_at: string | null;
  last_success_at: string | null;
  last_error: string | null;
};

type SourceForm = {
  source_name: string;
  organization: string;
  source_url: string;
  state: string;
  default_notice_category: NoticeCategory;
};

const initialForm: SourceForm = {
  source_name: '',
  organization: '',
  source_url: '',
  state: 'All India',
  default_notice_category: 'recruitment_notice',
};

// This mirrors the server allowlist. The server-side pinned downloader remains
// authoritative and rejects any unapproved host, redirect or private IP.
const approvedSourceDomains = [
  'bpsc.bihar.gov.in','bssc.bihar.gov.in','ctet.nic.in','ssc.gov.in','upsc.gov.in',
  'nta.gov.in','nta.ac.in','ibps.in','sbi.bank.in','bceceboard.bihar.gov.in',
  'scert.bihar.gov.in','navodaya.gov.in','biharboardonline.com',
  'consortiumofnlus.ac.in','iitm.ac.in','iitkgp.ac.in','jest.org.in','icai.org',
  'icsi.edu','uceed.iitb.ac.in','nata.in','bitsadmission.com','vit.ac.in',
  'iimcat.ac.in','nationallawuniversitydelhi.in','set-test.org','natboard.edu.in',
  'jeeadv.ac.in','wbjeeb.nic.in','iitb.ac.in','nid.edu','iimidr.ac.in',
  'mahacet.org','karnataka.gov.in'
];

const categoryOptions: Array<{ value: NoticeCategory; label: string }> = [
  { value: 'government_job', label: 'Government job vacancy' },
  { value: 'recruitment_notice', label: 'Recruitment notices & updates' },
  { value: 'admission', label: 'Entrance exams & admissions' },
  { value: 'admit_card', label: 'Admit cards' },
  { value: 'result_answer_key', label: 'Results & answer keys' },
  { value: 'syllabus', label: 'Syllabus' },
  { value: 'other_update', label: 'Other updates' },
];

function formatDate(value: string | null) {
  if (!value) return 'Not checked yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : date.toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
}

function isApprovedSourceUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
      return false;
    }
    const host = url.hostname.toLowerCase();
    return approvedSourceDomains.some(root => host === root || host.endsWith('.' + root));
  } catch {
    return false;
  }
}

export default function GovernmentJobSourcesPage() {
  const router = useRouter();
  const [sources, setSources] = useState<Source[]>([]);
  const [form, setForm] = useState<SourceForm>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadSources = useCallback(async () => {
    if (!supabase) {
      setErrorMessage('Supabase connection is not configured.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('government_job_sources')
      .select('id,source_name,organization,source_url,source_type,state,is_active,check_interval_minutes,default_notice_category,last_checked_at,last_success_at,last_error')
      .order('source_name', { ascending: true });

    if (error) {
      setErrorMessage('Could not load official sources: ' + error.message);
    } else {
      setSources((data || []) as Source[]);
      setErrorMessage('');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    async function checkAdmin() {
      if (!supabase) {
        setErrorMessage('Supabase connection is not configured.');
        setLoading(false);
        return;
      }
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace('/admin/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle();
      if (profile?.role !== 'admin') {
        router.replace('/student/dashboard');
        return;
      }
      if (active) await loadSources();
    }
    checkAdmin();
    return () => { active = false; };
  }, [loadSources, router]);

  function updateForm<K extends keyof SourceForm>(key: K, value: SourceForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }

  function editSource(source: Source) {
    setEditingId(source.id);
    setForm({
      source_name: source.source_name || '',
      organization: source.organization || '',
      source_url: source.source_url || '',
      state: source.state || 'All India',
      default_notice_category: source.default_notice_category || 'recruitment_notice',
    });
    setMessage('');
    setErrorMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const name = form.source_name.trim();
    const url = form.source_url.trim();

    if (!name || !url || !form.organization.trim()) {
      setErrorMessage('Source name, organisation and official URL are required.');
      return;
    }
    if (!isApprovedSourceUrl(url)) {
      setErrorMessage('Use HTTPS and a host already approved by the secure collector. New domains must first be reviewed and added to the server allowlist.');
      return;
    }

    setBusy(true);
    setMessage('');
    setErrorMessage('');

    const payload = {
      source_name: name,
      organization: form.organization.trim(),
      source_url: url,
      source_type: 'website',
      state: form.state.trim() || 'All India',
      default_notice_category: form.default_notice_category,
      check_interval_minutes: 1440,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase.from('government_job_sources').update(payload).eq('id', editingId)
      : await supabase.from('government_job_sources').insert({ ...payload, is_active: true });

    if (result.error) {
      setErrorMessage('Could not save source: ' + result.error.message);
    } else {
      setMessage(editingId ? 'Official source updated.' : 'Official source added and activated.');
      resetForm();
      await loadSources();
    }
    setBusy(false);
  }

  async function setSourceActive(source: Source, active: boolean) {
    if (!supabase || busy) return;
    setBusy(true);
    setMessage('');
    setErrorMessage('');

    const { error } = await supabase
      .from('government_job_sources')
      .update({ is_active: active, updated_at: new Date().toISOString() })
      .eq('id', source.id);

    if (error) setErrorMessage('Could not update source: ' + error.message);
    else {
      setMessage(active ? 'Source activated.' : 'Source paused. Existing discoveries are preserved.');
      await loadSources();
    }
    setBusy(false);
  }

  const activeCount = sources.filter(source => source.is_active).length;
  const failedCount = sources.filter(source => source.is_active && !!source.last_error).length;

  if (loading) {
    return <main className="admin-loading">Checking administrator access…</main>;
  }

  return (
    <main className="admin-shell">
      <AdminSidebar />
      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-kicker">EDUAXIS INDIA / ADMIN</div>
            <h1>Official Source Management</h1>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a className="admin-logout" href="/admin/government-jobs/discoveries">Review Discoveries</a>
            <a className="admin-logout" href="/admin/government-jobs">Government Jobs</a>
          </div>
        </header>

        <div style={{ padding: '25px 0' }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
            <div className="admin-card" style={{ padding: 16, minWidth: 160 }}>
              <div style={{ color: '#647b91', fontSize: 12 }}>Configured sources</div>
              <strong style={{ fontSize: 25 }}>{sources.length}</strong>
            </div>
            <div className="admin-card" style={{ padding: 16, minWidth: 160 }}>
              <div style={{ color: '#647b91', fontSize: 12 }}>Active sources</div>
              <strong style={{ fontSize: 25 }}>{activeCount}</strong>
            </div>
            <div className="admin-card" style={{ padding: 16, minWidth: 160 }}>
              <div style={{ color: '#647b91', fontSize: 12 }}>Active sources with errors</div>
              <strong style={{ fontSize: 25, color: failedCount ? '#bd2525' : '#087443' }}>{failedCount}</strong>
            </div>
          </div>

          {message && <div style={{ padding: 12, margin: '15px 0', background: '#e5f8ef', color: '#087443', borderRadius: 8 }}>{message}</div>}
          {errorMessage && <div role="alert" style={{ padding: 12, margin: '15px 0', background: '#fff0f0', color: '#bd2525', borderRadius: 8 }}>{errorMessage}</div>}

          <section className="admin-card" style={{ padding: 22, marginBottom: 24 }}>
            <h2 style={{ marginTop: 0 }}>{editingId ? 'Edit official source' : 'Add an official source'}</h2>
            <p style={{ color: '#647b91', lineHeight: 1.65 }}>
              Use the authority’s own notices, recruitment or admission page. New source domains are fetched only after they are added to the server-side secure allowlist.
            </p>
            <form onSubmit={saveSource} style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
              <div>
                <label htmlFor="source-name">Source name *</label>
                <input id="source-name" required value={form.source_name} onChange={event => updateForm('source_name', event.target.value)} style={{ width: '100%', padding: 11, border: '1px solid #dce5ec', borderRadius: 8 }} />
              </div>
              <div>
                <label htmlFor="source-org">Organisation *</label>
                <input id="source-org" required value={form.organization} onChange={event => updateForm('organization', event.target.value)} style={{ width: '100%', padding: 11, border: '1px solid #dce5ec', borderRadius: 8 }} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="source-url">Official notices / recruitment URL *</label>
                <input id="source-url" type="url" required value={form.source_url} onChange={event => updateForm('source_url', event.target.value)} placeholder="https://official.gov.in/notices" style={{ width: '100%', padding: 11, border: '1px solid #dce5ec', borderRadius: 8 }} />
              </div>
              <div>
                <label htmlFor="source-state">State / Coverage</label>
                <input id="source-state" value={form.state} onChange={event => updateForm('state', event.target.value)} placeholder="All India or Bihar" style={{ width: '100%', padding: 11, border: '1px solid #dce5ec', borderRadius: 8 }} />
              </div>
              <div>
                <label htmlFor="source-default">Default notice category</label>
                <select id="source-default" value={form.default_notice_category} onChange={event => updateForm('default_notice_category', event.target.value as NoticeCategory)} style={{ width: '100%', padding: 11, border: '1px solid #dce5ec', borderRadius: 8 }}>
                  {categoryOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" disabled={busy} style={{ padding: '10px 16px', border: 0, borderRadius: 8, background: '#102d49', color: '#fff', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>
                  {busy ? 'Saving…' : editingId ? 'Save Source' : 'Add Source'}
                </button>
                {editingId && <button type="button" onClick={resetForm} disabled={busy} style={{ padding: '10px 16px', border: '1px solid #dce5ec', borderRadius: 8, background: '#fff', color: '#34536e', fontWeight: 700 }}>Cancel Edit</button>}
              </div>
            </form>
          </section>

          <section>
            <h2>Configured Official Websites</h2>
            <p style={{ color: '#647b91', lineHeight: 1.65 }}>
              The collector checks active sources on the daily schedule. A collection error does not publish anything; it is shown here for administrator review.
            </p>
            <div style={{ display: 'grid', gap: 13 }}>
              {sources.map(source => (
                <article key={source.id} className="admin-card" style={{ padding: 18, borderLeft: source.is_active ? '4px solid #0b8f65' : '4px solid #9aa9b7' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 350px' }}>
                      <strong style={{ fontSize: 17 }}>{source.source_name}</strong>
                      <div style={{ color: '#647b91', fontSize: 13, marginTop: 4 }}>{source.organization} · {source.state || 'All India'}</div>
                      <a href={source.source_url} target="_blank" rel="noopener noreferrer" style={{ color: '#087d91', fontSize: 13, overflowWrap: 'anywhere' }}>{source.source_url}</a>
                      <div style={{ marginTop: 8, color: '#526b80', fontSize: 13 }}>
                        Default category: <b>{categoryOptions.find(option => option.value === source.default_notice_category)?.label || source.default_notice_category}</b>
                      </div>
                      <div style={{ marginTop: 8, color: '#647b91', fontSize: 12 }}>Last checked: {formatDate(source.last_checked_at)} · Last successful: {formatDate(source.last_success_at)}</div>
                      {source.last_error && <div style={{ marginTop: 8, padding: 9, borderRadius: 7, background: '#fff0f0', color: '#a52626', fontSize: 12 }}>Last error: {source.last_error}</div>}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ padding: '6px 10px', borderRadius: 20, fontSize: 12, fontWeight: 800, background: source.is_active ? '#e5f8ef' : '#edf3f8', color: source.is_active ? '#087443' : '#526b80' }}>{source.is_active ? 'Active' : 'Paused'}</span>
                      <button type="button" disabled={busy} onClick={() => editSource(source)} style={{ padding: '8px 12px', border: '1px solid #dce5ec', borderRadius: 7, background: '#fff', color: '#174a7c', fontWeight: 700 }}>Edit</button>
                      <button type="button" disabled={busy} onClick={() => setSourceActive(source, !source.is_active)} style={{ padding: '8px 12px', border: 0, borderRadius: 7, background: source.is_active ? '#fff0f0' : '#e5f8ef', color: source.is_active ? '#a52626' : '#087443', fontWeight: 700 }}>
                        {source.is_active ? 'Pause' : 'Activate'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
