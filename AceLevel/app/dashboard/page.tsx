'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'];
const SUBJECTS = [
  'Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature',
  'Psychology', 'History', 'Geography', 'Economics', 'Business Studies',
  'Computer Science', 'Sociology',
];

interface Message { id: string; role: 'user' | 'assistant'; content: string; proveIt?: string; }
interface WeakTopic { topic: string; subject: string; times_asked: number; }
interface ExamDate { id: string; subject: string; exam_board: string; paper_name: string; exam_date: string; }

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^### (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^## (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^# (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid #e5e7eb;margin:10px 0"/>')
    .replace(/\n/g, '<br/>');
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(dateStr);
  return Math.ceil((exam.getTime() - today.getTime()) / 86400000);
}

function calculateStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (dates[0] !== today && dates[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) streak++;
    else break;
  }
  return streak;
}

const card: React.CSSProperties = {
  background: 'white',
  border: '1px solid #E2E8F0',
  borderRadius: '12px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [isPro, setIsPro] = useState(false);

  const [streak, setStreak] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [topicsComplete, setTopicsComplete] = useState(0);
  const [nextExam, setNextExam] = useState<ExamDate | null>(null);

  const [examBoard, setExamBoard] = useState('OCR');
  const [subject, setSubject] = useState('Biology');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [limitReached, setLimitReached] = useState(false);

  const [proveItMode, setProveItMode] = useState(false);

  const [showDecoder, setShowDecoder] = useState(false);
  const [decoderQuestion, setDecoderQuestion] = useState('');
  const [decoderResult, setDecoderResult] = useState('');
  const [decoderLoading, setDecoderLoading] = useState(false);

  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }
      setUserId(user.id);
      setUserEmail(user.email ?? '');

      const { data: profile } = await supabase
        .from('profiles').select('subscription_status').eq('id', user.id).single();
      const pro = profile?.subscription_status === 'pro';
      setIsPro(pro);

      const today = new Date().toISOString().split('T')[0];
      const { data: countData } = await supabase
        .from('question_counts').select('count')
        .eq('user_id', user.id).eq('date', today).maybeSingle();
      const count = countData?.count ?? 0;
      setQuestionCount(count);
      if (count >= 5 && !pro) setLimitReached(true);

      const { data: qDates } = await supabase
        .from('question_counts').select('date')
        .eq('user_id', user.id).order('date', { ascending: false });
      setStreak(calculateStreak((qDates ?? []).map((d: { date: string }) => d.date)));

      const { count: topicCount } = await supabase
        .from('topic_progress').select('*', { count: 'exact', head: true })
        .eq('user_id', user.id).eq('completed', true);
      setTopicsComplete(topicCount ?? 0);

      const { data: wData } = await supabase
        .from('weakness_tracking').select('topic, subject, times_asked')
        .eq('user_id', user.id).order('times_asked', { ascending: false }).limit(5);
      if (wData) setWeakTopics(wData as WeakTopic[]);

      try {
        const { data: examData } = await supabase
          .from('exam_dates').select('*')
          .eq('user_id', user.id)
          .gte('exam_date', today)
          .order('exam_date', { ascending: true })
          .limit(1).maybeSingle();
        if (examData) setNextExam(examData as ExamDate);
      } catch { /* table may not exist yet */ }
    };
    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const trackWeakness = async (currentTopic: string) => {
    if (!userId || !currentTopic.trim()) return;
    await supabase.from('weakness_tracking').upsert(
      { user_id: userId, exam_board: examBoard, subject, topic: currentTopic.trim(), times_asked: 1, last_practiced: new Date().toISOString() },
      { onConflict: 'user_id,exam_board,subject,topic', ignoreDuplicates: false }
    );
    const { data: wData } = await supabase
      .from('weakness_tracking').select('topic, subject, times_asked')
      .eq('user_id', userId).order('times_asked', { ascending: false }).limit(5);
    if (wData) setWeakTopics(wData as WeakTopic[]);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const sendMessage = async () => {
    const hasContent = message.trim() || imageFile;
    if (!hasContent || loading) return;
    if (!isPro && questionCount >= 5) { setLimitReached(true); return; }

    const userMsg = message.trim() || 'Please look at this image and help me understand it for my A-Level studies';
    const currentImageFile = imageFile;
    const currentImagePreview = imagePreview;

    setMessage('');
    setImageFile(null);
    setImagePreview(null);
    if (currentImagePreview) URL.revokeObjectURL(currentImagePreview);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    const msgId = Date.now().toString();
    setMessages(prev => [...prev, { id: msgId, role: 'user', content: userMsg }]);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }

      const { data: topWeakData } = await supabase
        .from('weakness_tracking').select('topic')
        .eq('user_id', user.id).order('times_asked', { ascending: false }).limit(3);
      const weakTopicsList = (topWeakData ?? []).map((r: { topic: string }) => r.topic);

      let imgBase64: string | undefined;
      let imgMediaType: string | undefined;
      if (currentImageFile) {
        imgBase64 = await toBase64(currentImageFile);
        imgMediaType = currentImageFile.type;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg, examBoard, subject, topic, userId: user.id, weakTopics: weakTopicsList,
          ...(imgBase64 && { imageBase64: imgBase64, imageMediaType: imgMediaType }),
        }),
      });

      const data = await res.json();
      const replyId = (Date.now() + 1).toString();

      let proveItQuestion: string | undefined;
      if (proveItMode) {
        const piRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `The student just received an explanation. Generate ONE short probing follow-up question to test deeper understanding. Make it harder — ask about a specific mechanism, exception or application. Just the question, nothing else.`,
            examBoard, subject, topic,
          }),
        });
        const piData = await piRes.json();
        proveItQuestion = piData.reply;
      }

      setMessages(prev => [...prev, { id: replyId, role: 'assistant', content: data.reply, proveIt: proveItQuestion }]);
      if (topic.trim()) trackWeakness(topic);

      const today = new Date().toISOString().split('T')[0];
      const { data: newCount } = await supabase.rpc('increment_question_count', { p_user_id: user.id, p_date: today });
      if (newCount !== null) {
        setQuestionCount(newCount);
        if (newCount >= 5 && !isPro) setLimitReached(true);
      }
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: 'Connection error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const decodeQuestion = async () => {
    if (!decoderQuestion.trim()) return;
    setDecoderLoading(true);
    setDecoderResult('');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `This is an A-Level ${examBoard} ${subject} exam question. Identify the command word and respond with: 1) COMMAND WORD: [word] 2) WHAT IT MEANS: [2 sentences] 3) STRUCTURE REQUIRED: [bullet points of what to include] 4) MARK ALLOCATION ADVICE: [how to allocate time/marks across AOs] 5) TEMPLATE OPENING: [give an example opening sentence that would score marks] 6) COMMON MISTAKE: [one thing students always get wrong with this command word]. Question: ${decoderQuestion}`,
          examBoard, subject, topic,
        }),
      });
      const data = await res.json();
      setDecoderResult(data.reply);
    } catch {
      setDecoderResult('Error decoding question. Please try again.');
    } finally {
      setDecoderLoading(false);
    }
  };

  const firstName = (() => {
    if (!userEmail) return 'there';
    const prefix = userEmail.split('@')[0].split('.')[0];
    return prefix.charAt(0).toUpperCase() + prefix.slice(1);
  })();

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>

        {/* Greeting */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '600', color: '#0F172A', margin: 0 }}>
            {getGreeting()}, {firstName} 👋
          </h1>
          <p style={{ fontSize: '16px', color: '#6B7280', margin: '6px 0 0' }}>
            Ready to revise? Your exam is getting closer.
          </p>
        </div>

        {/* Exam countdown banner */}
        {nextExam && (
          <div style={{
            background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '12px',
            padding: '14px 20px', marginBottom: '24px',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <span style={{ fontSize: '16px' }}>📅</span>
            <span style={{ fontSize: '14px', color: '#1D4ED8', fontWeight: '500' }}>
              {nextExam.exam_board} {nextExam.subject} {nextExam.paper_name} — {daysUntil(nextExam.exam_date)} days away
            </span>
            <a href="/settings" style={{ marginLeft: 'auto', fontSize: '12px', color: '#3B82F6', textDecoration: 'none' }}>
              Manage exams →
            </a>
          </div>
        )}

        {/* Stats row */}
        <div
          className="stats-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}
        >
          <div style={{ ...card, padding: '20px' }}>
            <div style={{ fontSize: '22px', marginBottom: '8px' }}>🔥</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#0F172A', marginBottom: '3px' }}>{streak}</div>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>Day streak</div>
          </div>
          <div style={{ ...card, padding: '20px' }}>
            <div style={{ fontSize: '22px', marginBottom: '8px' }}>💬</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#0F172A', marginBottom: '3px' }}>
              {isPro ? '∞' : `${questionCount}/5`}
            </div>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>Questions today</div>
          </div>
          <div style={{ ...card, padding: '20px' }}>
            <div style={{ fontSize: '22px', marginBottom: '8px' }}>📋</div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#0F172A', marginBottom: '3px' }}>{topicsComplete}</div>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>Topics complete</div>
          </div>
          <div style={{ ...card, padding: '20px' }}>
            <div style={{ fontSize: '22px', marginBottom: '8px' }}>⭐</div>
            <div style={{ marginBottom: '3px' }}>
              {isPro
                ? <span style={{ fontSize: '13px', background: '#D1FAE5', color: '#065F46', padding: '4px 12px', borderRadius: '20px', fontWeight: '600' }}>Pro ✓</span>
                : <span style={{ fontSize: '13px', background: '#F1F5F9', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontWeight: '600' }}>Free</span>
              }
            </div>
            <div style={{ fontSize: '13px', color: '#6B7280', marginTop: '4px' }}>Account status</div>
          </div>
        </div>

        {/* Quick action cards */}
        <div
          className="actions-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}
        >
          {[
            { icon: '✏️', title: 'Practice Questions', desc: 'Generate and answer exam questions', href: '/practice', bg: '#EFF6FF', border: '#BFDBFE' },
            { icon: '📊', title: 'Analyse My Answer', desc: 'Compare your answer to the mark scheme', href: '/analyze', bg: '#F0FDF4', border: '#BBF7D0' },
            { icon: '⏱️', title: 'Timed Exam', desc: 'Simulate real exam conditions', href: '/exam', bg: '#FFFBEB', border: '#FDE68A' },
            { icon: '📋', title: 'Spec Tracker', desc: 'Track your revision progress', href: '/topics', bg: '#FDF4FF', border: '#E9D5FF' },
          ].map(c => (
            <a
              key={c.href}
              href={c.href}
              style={{
                background: c.bg, border: `1px solid ${c.border}`, borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                padding: '24px', textDecoration: 'none', display: 'block',
                transition: 'box-shadow 0.15s',
              }}
            >
              <div style={{ fontSize: '28px', marginBottom: '10px' }}>{c.icon}</div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A', marginBottom: '4px' }}>{c.title}</div>
              <div style={{ fontSize: '13px', color: '#6B7280' }}>{c.desc}</div>
            </a>
          ))}
        </div>

        {/* Weak areas */}
        {weakTopics.length > 0 && (
          <div style={{ ...card, padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0F172A', margin: '0 0 12px' }}>
              Your weak areas
            </h3>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {weakTopics.map((w, i) => (
                <span
                  key={i}
                  style={{
                    background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE',
                    borderRadius: '20px', padding: '4px 12px', fontSize: '12px', fontWeight: '500',
                  }}
                >
                  {w.topic} · {w.times_asked} session{w.times_asked !== 1 ? 's' : ''}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Chat card */}
        <div style={{ ...card }}>
          {/* Selectors + controls */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px', alignItems: 'center' }}>
              <select
                value={examBoard} onChange={e => setExamBoard(e.target.value)}
                style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white', color: '#374151' }}
              >
                {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <select
                value={subject} onChange={e => setSubject(e.target.value)}
                style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white', color: '#374151' }}
              >
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input
                type="text" value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="Topic (e.g. Cell structure)"
                style={{ flex: 1, minWidth: '160px', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', color: '#374151' }}
              />
              <label style={{
                display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer',
                fontSize: '13px', color: proveItMode ? '#7C3AED' : '#6B7280',
                fontWeight: proveItMode ? '500' : '400', userSelect: 'none', marginLeft: 'auto',
              }}>
                <div
                  onClick={() => setProveItMode(p => !p)}
                  style={{
                    width: '36px', height: '20px', background: proveItMode ? '#7C3AED' : '#D1D5DB',
                    borderRadius: '10px', position: 'relative', cursor: 'pointer',
                    transition: 'background 0.2s', flexShrink: 0,
                  }}
                >
                  <div style={{
                    position: 'absolute', top: '2px', left: proveItMode ? '18px' : '2px',
                    width: '16px', height: '16px', background: 'white', borderRadius: '50%',
                    transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }} />
                </div>
                🧠 Prove It
              </label>
            </div>

            <button
              onClick={() => setShowDecoder(p => !p)}
              style={{
                background: showDecoder ? '#EFF6FF' : 'none', border: '1px solid #E2E8F0',
                borderRadius: '8px', padding: '6px 14px', fontSize: '13px',
                color: showDecoder ? '#2563EB' : '#6B7280', cursor: 'pointer',
                fontWeight: showDecoder ? '500' : '400',
              }}
            >
              🔍 Decode this question
            </button>

            {showDecoder && (
              <div style={{ marginTop: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px' }}>
                <p style={{ fontSize: '12px', fontWeight: '600', color: '#374151', margin: '0 0 8px' }}>COMMAND WORD DECODER</p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text" value={decoderQuestion} onChange={e => setDecoderQuestion(e.target.value)}
                    placeholder="Paste your exam question here..."
                    style={{ flex: 1, border: '1px solid #E2E8F0', borderRadius: '8px', padding: '8px 12px', fontSize: '13px' }}
                  />
                  <button
                    onClick={decodeQuestion} disabled={decoderLoading}
                    style={{ background: decoderLoading ? '#93C5FD' : '#2563EB', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    {decoderLoading ? '...' : 'Decode'}
                  </button>
                </div>
                {decoderResult && (
                  <div style={{ marginTop: '10px', fontSize: '13px', color: '#1F2937', lineHeight: '1.7' }}>
                    <span dangerouslySetInnerHTML={{ __html: renderMarkdown(decoderResult) }} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Messages */}
          <div style={{ height: '400px', overflowY: 'auto', padding: '20px' }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', paddingTop: '48px' }}>
                <div style={{ fontSize: '36px', marginBottom: '12px' }}>🎓</div>
                <p style={{ fontSize: '15px', fontWeight: '500', color: '#6B7280' }}>Start your tutoring session</p>
                <p style={{ fontSize: '13px', marginTop: '4px', color: '#9CA3AF' }}>Ask a question or upload an image below</p>
              </div>
            )}

            {messages.map(msg => (
              <div key={msg.id}>
                <div style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: msg.proveIt ? '8px' : '16px' }}>
                  <div style={{
                    maxWidth: '72%', borderRadius: '18px', padding: '12px 16px',
                    fontSize: '14px', lineHeight: '1.7',
                    background: msg.role === 'user' ? '#3B82F6' : '#F1F5F9',
                    color: msg.role === 'user' ? 'white' : '#1F2937',
                  }}>
                    {msg.role === 'user'
                      ? msg.content
                      : <span dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
                    }
                  </div>
                </div>
                {msg.proveIt && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '16px' }}>
                    <div style={{ maxWidth: '72%', borderLeft: '3px solid #F97316', background: '#FFF7ED', borderRadius: '0 12px 12px 0', padding: '10px 14px', fontSize: '13px', color: '#1F2937', lineHeight: '1.6' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#EA580C', display: 'block', marginBottom: '4px' }}>Prove it:</span>
                      {msg.proveIt}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', marginBottom: '16px' }}>
                <div style={{ background: '#F1F5F9', borderRadius: '18px', padding: '12px 16px', fontSize: '14px', color: '#6B7280' }}>Thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Limit reached */}
          {limitReached && !isPro && (
            <div style={{ background: '#EFF6FF', borderTop: '1px solid #BFDBFE', padding: '14px 20px', textAlign: 'center' }}>
              <p style={{ fontSize: '14px', color: '#1D4ED8', margin: '0 0 8px' }}>You&apos;ve used all 5 free questions for today.</p>
              <button
                onClick={() => router.push('/upgrade')}
                style={{ background: '#3B82F6', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '14px', cursor: 'pointer', fontWeight: '500' }}
              >
                Upgrade to Pro — £7.99/month
              </button>
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '16px 20px', borderTop: '1px solid #F1F5F9' }}>
            <input
              type="file" ref={fileInputRef} onChange={handleImageSelect}
              accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }}
            />
            {imagePreview && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Upload preview" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'block' }} />
                  <button onClick={removeImage} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '18px', height: '18px', borderRadius: '50%', background: '#DC2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>×</button>
                </div>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Image ready to send</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="text" value={message} onChange={e => setMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder={limitReached && !isPro ? 'Upgrade to Pro to continue...' : 'Ask a question...'}
                disabled={limitReached && !isPro}
                style={{ flex: 1, border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', outline: 'none', color: '#374151' }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={limitReached && !isPro}
                title="Attach image"
                style={{ background: 'none', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px', fontSize: '16px', cursor: limitReached && !isPro ? 'default' : 'pointer', color: '#6B7280', flexShrink: 0 }}
              >
                📎
              </button>
              <button
                onClick={sendMessage} disabled={loading || (limitReached && !isPro)}
                style={{ background: loading ? '#93C5FD' : '#3B82F6', color: 'white', border: 'none', borderRadius: '12px', padding: '12px 20px', fontSize: '14px', cursor: 'pointer', fontWeight: '500', flexShrink: 0 }}
              >
                {loading ? '...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
