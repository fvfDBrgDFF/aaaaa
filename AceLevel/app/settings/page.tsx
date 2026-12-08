'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'];
const SUBJECTS = [
  'Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature',
  'Psychology', 'History', 'Geography', 'Economics', 'Business Studies',
  'Computer Science', 'Sociology',
];

interface ExamDate {
  id: string;
  subject: string;
  exam_board: string;
  paper_name: string;
  exam_date: string;
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(dateStr);
  return Math.ceil((exam.getTime() - today.getTime()) / 86400000);
}

const card: React.CSSProperties = {
  background: 'white',
  border: '1px solid #E2E8F0',
  borderRadius: '12px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  padding: '24px',
  marginBottom: '20px',
};

const label: React.CSSProperties = {
  display: 'block', fontSize: '13px', fontWeight: '500',
  color: '#374151', marginBottom: '6px',
};

const input: React.CSSProperties = {
  width: '100%', border: '1px solid #E2E8F0', borderRadius: '8px',
  padding: '9px 12px', fontSize: '14px', color: '#374151',
  boxSizing: 'border-box',
};

const select: React.CSSProperties = {
  border: '1px solid #E2E8F0', borderRadius: '8px',
  padding: '9px 12px', fontSize: '14px', background: 'white', color: '#374151',
};

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [isPro, setIsPro] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const [examDates, setExamDates] = useState<ExamDate[]>([]);
  const [newSubject, setNewSubject] = useState('Biology');
  const [newBoard, setNewBoard] = useState('OCR');
  const [newPaper, setNewPaper] = useState('');
  const [newDate, setNewDate] = useState('');
  const [savingExam, setSavingExam] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [tablesExist, setTablesExist] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }
      setUserId(user.id);
      setUserEmail(user.email ?? '');

      const { data: profile } = await supabase
        .from('profiles').select('subscription_status, display_name').eq('id', user.id).single();
      setIsPro(profile?.subscription_status === 'pro');
      setDisplayName(profile?.display_name ?? '');

      try {
        const { data: exams, error } = await supabase
          .from('exam_dates').select('*')
          .eq('user_id', user.id)
          .order('exam_date', { ascending: true });
        if (error) { setTablesExist(false); return; }
        setExamDates((exams ?? []) as ExamDate[]);
      } catch {
        setTablesExist(false);
      }
    };
    init();
  }, []);

  const saveDisplayName = async () => {
    if (!userId) return;
    setSavingName(true);
    await supabase.from('profiles').update({ display_name: displayName }).eq('id', userId);
    setSavingName(false);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const addExam = async () => {
    if (!newDate || !newPaper.trim() || !userId) return;
    setSavingExam(true);
    const { data, error } = await supabase.from('exam_dates').insert({
      user_id: userId, subject: newSubject, exam_board: newBoard,
      paper_name: newPaper.trim(), exam_date: newDate,
    }).select().single();
    setSavingExam(false);
    if (!error && data) {
      setExamDates(prev => [...prev, data as ExamDate].sort((a, b) => a.exam_date.localeCompare(b.exam_date)));
      setNewPaper('');
      setNewDate('');
    }
  };

  const deleteExam = async (id: string) => {
    await supabase.from('exam_dates').delete().eq('id', id);
    setExamDates(prev => prev.filter(e => e.id !== id));
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      const res = await fetch('/api/delete-account', { method: 'POST' });
      if (res.ok) {
        await supabase.auth.signOut();
        router.push('/');
      }
    } catch {
      setDeleting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
        <div style={{ maxWidth: '680px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '600', color: '#0F172A', margin: '0 0 6px' }}>Settings</h1>
          <p style={{ fontSize: '14px', color: '#6B7280', margin: '0 0 28px' }}>Manage your profile, exams and account</p>

          {/* Profile */}
          <div style={card}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A', margin: '0 0 16px' }}>Profile</h2>
            <div style={{ marginBottom: '14px' }}>
              <span style={label}>Email</span>
              <input
                type="text" value={userEmail} readOnly
                style={{ ...input, background: '#F8FAFC', color: '#6B7280' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <span style={label}>Display name</span>
              <input
                type="text" value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="How should we greet you?"
                style={input}
              />
            </div>
            <button
              onClick={saveDisplayName} disabled={savingName}
              style={{ background: nameSaved ? '#10B981' : '#3B82F6', color: 'white', border: 'none', borderRadius: '8px', padding: '9px 20px', fontSize: '14px', cursor: 'pointer', fontWeight: '500' }}
            >
              {nameSaved ? '✓ Saved' : savingName ? 'Saving...' : 'Save changes'}
            </button>
          </div>

          {/* My Exams */}
          <div style={card}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A', margin: '0 0 16px' }}>My Upcoming Exams</h2>

            {!tablesExist && (
              <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px', color: '#92400E' }}>
                ⚠️ Run the database migration to enable exam tracking. See <code>supabase/migrations/</code> for the SQL file.
              </div>
            )}

            {tablesExist && (
              <>
                {examDates.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#9CA3AF', marginBottom: '20px' }}>No exams added yet.</p>
                ) : (
                  <div style={{ marginBottom: '20px' }}>
                    {examDates.map(exam => {
                      const days = daysUntil(exam.exam_date);
                      const isPast = days < 0;
                      return (
                        <div
                          key={exam.id}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '12px 0', borderBottom: '1px solid #F1F5F9',
                          }}
                        >
                          <div>
                            <p style={{ fontSize: '14px', fontWeight: '500', color: '#0F172A', margin: '0 0 2px' }}>
                              {exam.exam_board} {exam.subject} — {exam.paper_name}
                            </p>
                            <p style={{ fontSize: '12px', color: isPast ? '#9CA3AF' : '#3B82F6', margin: 0, fontWeight: isPast ? '400' : '500' }}>
                              {isPast ? `${Math.abs(days)} days ago` : `${days} day${days !== 1 ? 's' : ''} away`}
                              {' · '}{new Date(exam.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                          <button
                            onClick={() => deleteExam(exam.id)}
                            style={{ background: 'none', border: '1px solid #FCA5A5', color: '#DC2626', borderRadius: '6px', padding: '4px 10px', fontSize: '12px', cursor: 'pointer' }}
                          >
                            Remove
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add exam form */}
                <p style={{ fontSize: '13px', fontWeight: '600', color: '#374151', margin: '0 0 12px' }}>Add an exam</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <span style={label}>Subject</span>
                    <select value={newSubject} onChange={e => setNewSubject(e.target.value)} style={{ ...select, width: '100%' }}>
                      {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <span style={label}>Exam Board</span>
                    <select value={newBoard} onChange={e => setNewBoard(e.target.value)} style={{ ...select, width: '100%' }}>
                      {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <span style={label}>Paper name</span>
                  <input
                    type="text" value={newPaper} onChange={e => setNewPaper(e.target.value)}
                    placeholder="e.g. Paper 1, Paper 2A..."
                    style={input}
                  />
                </div>
                <div style={{ marginBottom: '14px' }}>
                  <span style={label}>Exam date</span>
                  <input
                    type="date" value={newDate} onChange={e => setNewDate(e.target.value)}
                    min={today}
                    style={{ ...input, width: 'auto' }}
                  />
                </div>
                <button
                  onClick={addExam}
                  disabled={savingExam || !newDate || !newPaper.trim()}
                  style={{
                    background: savingExam ? '#93C5FD' : '#3B82F6', color: 'white',
                    border: 'none', borderRadius: '8px', padding: '9px 20px',
                    fontSize: '14px', cursor: 'pointer', fontWeight: '500',
                    opacity: !newDate || !newPaper.trim() ? 0.5 : 1,
                  }}
                >
                  {savingExam ? 'Adding...' : '+ Add exam'}
                </button>
              </>
            )}
          </div>

          {/* Subscription */}
          <div style={card}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A', margin: '0 0 16px' }}>Your Plan</h2>
            {isPro ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '13px', background: '#D1FAE5', color: '#065F46', padding: '5px 14px', borderRadius: '20px', fontWeight: '600' }}>Pro Plan ✓</span>
                <span style={{ fontSize: '14px', color: '#374151' }}>Unlimited questions every day</span>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '13px', background: '#F1F5F9', color: '#475569', padding: '5px 14px', borderRadius: '20px', fontWeight: '600' }}>Free Plan</span>
                  <span style={{ fontSize: '14px', color: '#374151' }}>5 questions per day</span>
                </div>
                <a
                  href="/upgrade"
                  style={{ display: 'inline-block', background: '#3B82F6', color: 'white', borderRadius: '8px', padding: '9px 20px', fontSize: '14px', fontWeight: '500', textDecoration: 'none' }}
                >
                  Upgrade to Pro — £7.99/month
                </a>
              </div>
            )}
          </div>

          {/* Account */}
          <div style={card}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A', margin: '0 0 16px' }}>Account</h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                onClick={handleSignOut}
                style={{ background: 'none', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '9px 18px', fontSize: '14px', color: '#374151', cursor: 'pointer' }}
              >
                Sign out
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                style={{ background: 'none', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '9px 18px', fontSize: '14px', color: '#DC2626', cursor: 'pointer' }}
              >
                Delete account
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete account modal */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', padding: '28px 32px',
            maxWidth: '440px', width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#0F172A', margin: '0 0 8px' }}>Delete account</h3>
            <p style={{ fontSize: '14px', color: '#6B7280', margin: '0 0 20px', lineHeight: '1.6' }}>
              This cannot be undone. All your data — messages, progress, weak areas — will be permanently deleted.
            </p>
            <p style={{ fontSize: '13px', color: '#374151', margin: '0 0 8px' }}>
              Type <strong>DELETE</strong> to confirm:
            </p>
            <input
              type="text" value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              style={{ ...input, marginBottom: '16px', borderColor: deleteConfirmText === 'DELETE' ? '#FCA5A5' : '#E2E8F0' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }}
                style={{ background: 'none', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '8px 18px', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'DELETE' || deleting}
                style={{
                  background: deleteConfirmText === 'DELETE' ? '#DC2626' : '#FCA5A5',
                  color: 'white', border: 'none', borderRadius: '8px',
                  padding: '8px 18px', fontSize: '14px', cursor: deleteConfirmText === 'DELETE' ? 'pointer' : 'default',
                  fontWeight: '500',
                }}
              >
                {deleting ? 'Deleting...' : 'Delete my account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
