'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const SUBJECTS = ['All', 'Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology'];

interface WeaknessRow {
  id: string;
  exam_board: string;
  subject: string;
  topic: string;
  times_asked: number;
  last_practiced: string;
}

interface ExamSession {
  id: string;
  subject: string;
  exam_board: string;
  topic: string;
  total_marks: number;
  possible_marks: number;
  created_at: string;
}

export default function ProgressPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState('');
  const [weaknesses, setWeaknesses] = useState<WeaknessRow[]>([]);
  const [examSessions, setExamSessions] = useState<ExamSession[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }
      setUserEmail(user.email ?? '');

      const [{ data: wData }, { data: eData }] = await Promise.all([
        supabase.from('weakness_tracking').select('*').eq('user_id', user.id).order('times_asked', { ascending: false }),
        supabase.from('exam_sessions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      ]);

      setWeaknesses((wData as WeaknessRow[]) ?? []);
      setExamSessions((eData as ExamSession[]) ?? []);
      setLoading(false);
    };
    init();
  }, []);

  const filteredWeaknesses = subjectFilter === 'All'
    ? weaknesses
    : weaknesses.filter(w => w.subject === subjectFilter);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch { return iso; }
  };

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>📈 Your revision history</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '28px' }}>Topics you've asked about most, and your past exam results</p>

        {loading ? (
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>Loading...</p>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', fontWeight: '500', color: '#374151' }}>Filter by subject:</label>
              <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
                style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '6px 10px', fontSize: '13px', background: 'white' }}>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {filteredWeaknesses.length === 0 ? (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '32px', textAlign: 'center', marginBottom: '28px' }}>
                <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>No revision data yet. Start chatting on the dashboard to track your topics.</p>
              </div>
            ) : (
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', marginBottom: '32px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', borderBottom: '1px solid #e2e8f0' }}>Topic</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', borderBottom: '1px solid #e2e8f0' }}>Subject</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', borderBottom: '1px solid #e2e8f0' }}>Exam Board</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '600', color: '#6b7280', borderBottom: '1px solid #e2e8f0' }}>Times Asked</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', borderBottom: '1px solid #e2e8f0' }}>Last Practised</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWeaknesses.map((w, i) => (
                      <tr key={w.id} style={{ background: i % 2 === 0 ? 'white' : '#fafafa' }}>
                        <td style={{ padding: '11px 16px', fontSize: '14px', color: '#1f2937', borderBottom: '1px solid #f3f4f6' }}>{w.topic}</td>
                        <td style={{ padding: '11px 16px', fontSize: '13px', color: '#6b7280', borderBottom: '1px solid #f3f4f6' }}>{w.subject}</td>
                        <td style={{ padding: '11px 16px', fontSize: '13px', color: '#6b7280', borderBottom: '1px solid #f3f4f6' }}>{w.exam_board}</td>
                        <td style={{ padding: '11px 16px', fontSize: '14px', color: '#2563eb', fontWeight: '600', textAlign: 'right', borderBottom: '1px solid #f3f4f6' }}>{w.times_asked}×</td>
                        <td style={{ padding: '11px 16px', fontSize: '13px', color: '#6b7280', borderBottom: '1px solid #f3f4f6' }}>{formatDate(w.last_practiced)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '12px' }}>Your exam results</h2>
            {examSessions.length === 0 ? (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
                <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>No exam sessions yet. Try the <a href="/exam" style={{ color: '#2563eb', textDecoration: 'none' }}>Timed Exam Simulator</a>.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {examSessions.map(s => {
                  const pct = s.possible_marks > 0 ? Math.round((s.total_marks / s.possible_marks) * 100) : 0;
                  const color = pct >= 70 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626';
                  return (
                    <div key={s.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937', margin: '0 0 2px' }}>{s.subject} — {s.topic}</p>
                        <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>{s.exam_board} · {formatDate(s.created_at)}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '16px', fontWeight: '700', color, margin: '0 0 1px' }}>{pct}%</p>
                        <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>{s.total_marks}/{s.possible_marks} marks</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      </div>
    </>
  );
}
