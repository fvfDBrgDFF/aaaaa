'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'];
const SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology'];
const QUESTION_COUNTS = [5, 10, 15];
const TIME_LIMITS = [30, 45, 60];

type ExamScreen = 'setup' | 'loading' | 'exam' | 'marking' | 'results';

interface ExamResult {
  question: string;
  answer: string;
  mark: string;
  feedback: string;
}

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br/>');
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function ExamPage() {
  const router = useRouter();
  const supabase = createClient();

  const [screen, setScreen] = useState<ExamScreen>('setup');
  const [examBoard, setExamBoard] = useState('OCR');
  const [subject, setSubject] = useState('Biology');
  const [topic, setTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [timeLimit, setTimeLimit] = useState(45);

  const [userEmail, setUserEmail] = useState('');
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [userId, setUserId] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prefetchedRef = useRef<string | null>(null);
  const prefetchingRef = useRef(false);
  const answersRef = useRef<string[]>([]);
  const autoSubmitRef = useRef(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return; }
      setUserId(user.id);
      setUserEmail(user.email ?? '');
    });
  }, []);

  useEffect(() => { answersRef.current = answers; }, [answers]);

  const fetchQuestion = useCallback(async (): Promise<string> => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Generate one exam-style ${examBoard} ${subject} question about ${topic || subject}. 4-8 marks. Give ONLY the question with mark allocation e.g. [6 marks]. Nothing else.`,
        examBoard, subject, topic: topic || subject,
      }),
    });
    const data = await res.json();
    return data.reply || 'Error generating question.';
  }, [examBoard, subject, topic]);

  const prefetchNext = useCallback(async () => {
    if (prefetchingRef.current) return;
    prefetchingRef.current = true;
    try {
      const q = await fetchQuestion();
      prefetchedRef.current = q;
    } finally {
      prefetchingRef.current = false;
    }
  }, [fetchQuestion]);

  const submitExam = useCallback(async (finalAnswers: string[], finalQuestions: string[]) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setScreen('marking');

    const resultsList: ExamResult[] = [];
    for (let i = 0; i < finalQuestions.length; i++) {
      const q = finalQuestions[i];
      const a = finalAnswers[i] || '(no answer)';
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `Mark this exam answer. Question: ${q}. Answer: ${a}. Subject: ${subject}. ExamBoard: ${examBoard}. Give: Mark X/Y, Key point hit, Key point missed, Model answer in 2 sentences.`,
            examBoard, subject, topic: topic || subject,
          }),
        });
        const data = await res.json();
        resultsList.push({ question: q, answer: a, mark: '', feedback: data.reply });
      } catch {
        resultsList.push({ question: q, answer: a, mark: '', feedback: 'Could not mark this answer.' });
      }
    }

    setResults(resultsList);
    setScreen('results');

    const totalPossible = finalQuestions.length * 6;
    const totalEarned = resultsList.reduce((sum, r) => {
      const m = r.feedback.match(/Mark[:\s]+(\d+)\s*\/\s*(\d+)/i);
      return sum + (m ? parseInt(m[1]) : 0);
    }, 0);

    if (userId) {
      await supabase.from('exam_sessions').insert({
        user_id: userId,
        subject,
        exam_board: examBoard,
        topic: topic || subject,
        total_marks: totalEarned,
        possible_marks: totalPossible,
      });
    }
  }, [subject, examBoard, topic, userId, supabase]);

  const startExam = async () => {
    if (!topic.trim()) { alert('Please enter a topic first'); return; }
    setScreen('loading');
    setQuestions([]);
    setAnswers([]);
    setCurrentAnswer('');
    setCurrentQIndex(0);
    prefetchedRef.current = null;

    try {
      const q0 = await fetchQuestion();
      setQuestions([q0]);
      setScreen('exam');
      setTimeLeft(timeLimit * 60);
      prefetchNext();

      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            if (!autoSubmitRef.current) {
              autoSubmitRef.current = true;
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      alert('Error starting exam. Please try again.');
      setScreen('setup');
    }
  };

  useEffect(() => {
    if (timeLeft === 0 && screen === 'exam' && autoSubmitRef.current) {
      autoSubmitRef.current = false;
      const finalAnswers = [...answersRef.current, currentAnswer];
      submitExam(finalAnswers, questions);
    }
  }, [timeLeft, screen, currentAnswer, questions, submitExam]);

  const goNext = async () => {
    const newAnswers = [...answers, currentAnswer];
    setAnswers(newAnswers);
    answersRef.current = newAnswers;
    setCurrentAnswer('');

    if (currentQIndex + 1 >= numQuestions) {
      submitExam(newAnswers, questions);
      return;
    }

    let nextQ: string;
    if (prefetchedRef.current) {
      nextQ = prefetchedRef.current;
      prefetchedRef.current = null;
    } else {
      nextQ = await fetchQuestion();
    }

    const newQuestions = [...questions, nextQ];
    setQuestions(newQuestions);
    setCurrentQIndex(prev => prev + 1);

    if (currentQIndex + 2 < numQuestions) {
      prefetchNext();
    }
  };

  const totalScore = results.reduce((sum, r) => {
    const m = r.feedback.match(/Mark[:\s]+(\d+)\s*\/\s*(\d+)/i);
    return sum + (m ? parseInt(m[1]) : 0);
  }, 0);
  const totalPossible = results.reduce((sum, r) => {
    const m = r.feedback.match(/Mark[:\s]+(\d+)\s*\/\s*(\d+)/i);
    return sum + (m ? parseInt(m[2]) : 6);
  }, 0);
  const pct = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;

  const timerColor = timeLeft < 60 ? '#dc2626' : timeLeft < 300 ? '#d97706' : '#1f2937';

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>

      {screen === 'setup' && (
        <div style={{ maxWidth: '560px', margin: '0 auto', padding: '40px 24px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>⏱️ Timed Exam Simulator</h1>
          <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '32px' }}>Set up your exam, then answer every question before time runs out</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '6px' }}>Exam Board</label>
              <select value={examBoard} onChange={e => setExamBoard(e.target.value)}
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '14px', background: 'white' }}>
                {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '6px' }}>Subject</label>
              <select value={subject} onChange={e => setSubject(e.target.value)}
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '14px', background: 'white' }}>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '6px' }}>Topic</label>
              <input type="text" value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Cell structure, Respiration..."
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '6px' }}>Number of questions</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {QUESTION_COUNTS.map(n => (
                  <button key={n} onClick={() => setNumQuestions(n)}
                    style={{ flex: 1, padding: '10px', border: `2px solid ${numQuestions === n ? '#2563eb' : '#d1d5db'}`, borderRadius: '8px', background: numQuestions === n ? '#eff6ff' : 'white', color: numQuestions === n ? '#2563eb' : '#374151', fontSize: '14px', fontWeight: numQuestions === n ? '600' : '400', cursor: 'pointer' }}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '6px' }}>Time limit</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {TIME_LIMITS.map(t => (
                  <button key={t} onClick={() => setTimeLimit(t)}
                    style={{ flex: 1, padding: '10px', border: `2px solid ${timeLimit === t ? '#2563eb' : '#d1d5db'}`, borderRadius: '8px', background: timeLimit === t ? '#eff6ff' : 'white', color: timeLimit === t ? '#2563eb' : '#374151', fontSize: '14px', fontWeight: timeLimit === t ? '600' : '400', cursor: 'pointer' }}>
                    {t} min
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px' }}>
            <p style={{ fontSize: '13px', color: '#92400e', margin: 0 }}>⚠️ Once started, you cannot go back. Answer all questions before time runs out.</p>
          </div>

          <button onClick={startExam}
            style={{ width: '100%', background: '#2563eb', color: 'white', border: 'none', borderRadius: '10px', padding: '14px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' }}>
            Start exam →
          </button>
        </div>
      )}

      {screen === 'loading' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
          <div style={{ fontSize: '32px' }}>⏱️</div>
          <p style={{ fontSize: '16px', color: '#6b7280' }}>Preparing your exam...</p>
        </div>
      )}

      {screen === 'exam' && questions[currentQIndex] && (
        <div style={{ maxWidth: '720px', margin: '0 auto', padding: '0 24px 40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #f3f4f6', marginBottom: '28px' }}>
            <span style={{ fontSize: '15px', fontWeight: '700', color: timerColor, fontVariantNumeric: 'tabular-nums' }}>⏱ {formatTime(timeLeft)}</span>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>Q{currentQIndex + 1} of {numQuestions}</span>
            <span style={{ fontSize: '13px', color: '#9ca3af' }}>{examBoard} {subject}</span>
          </div>

          <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#0369a1', marginBottom: '8px' }}>QUESTION {currentQIndex + 1}</p>
            <p style={{ fontSize: '15px', color: '#1f2937', lineHeight: '1.7', margin: 0 }}>{questions[currentQIndex]}</p>
          </div>

          <p style={{ fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>Your answer:</p>
          <textarea
            value={currentAnswer}
            onChange={e => setCurrentAnswer(e.target.value)}
            placeholder="Write your answer here..."
            style={{ width: '100%', minHeight: '160px', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px', fontSize: '14px', lineHeight: '1.6', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif', marginBottom: '16px' }}
          />

          <button onClick={goNext}
            style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '10px', padding: '12px 28px', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}>
            {currentQIndex + 1 >= numQuestions ? 'Submit exam ✓' : 'Next question →'}
          </button>
        </div>
      )}

      {screen === 'marking' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
          <div style={{ fontSize: '32px' }}>📝</div>
          <p style={{ fontSize: '16px', color: '#6b7280' }}>Marking your exam...</p>
          <p style={{ fontSize: '13px', color: '#9ca3af' }}>This may take a moment</p>
        </div>
      )}

      {screen === 'results' && (
        <div style={{ maxWidth: '720px', margin: '0 auto', padding: '32px 24px' }}>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '16px', padding: '24px', marginBottom: '28px', textAlign: 'center' }}>
            <p style={{ fontSize: '13px', color: '#15803d', fontWeight: '500', marginBottom: '4px' }}>EXAM COMPLETE</p>
            <p style={{ fontSize: '36px', fontWeight: '700', color: '#16a34a', margin: '0 0 4px' }}>{totalScore}/{totalPossible}</p>
            <p style={{ fontSize: '20px', color: '#15803d', fontWeight: '600', margin: 0 }}>{pct}%</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
            {results.map((r, i) => (
              <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ background: '#f8fafc', padding: '12px 16px', borderBottom: '1px solid #e2e8f0' }}>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#6b7280', margin: '0 0 4px' }}>Q{i + 1}</p>
                  <p style={{ fontSize: '14px', color: '#1f2937', margin: 0 }}>{r.question}</p>
                </div>
                <div style={{ padding: '12px 16px', background: '#fffbeb', borderBottom: '1px solid #e2e8f0' }}>
                  <p style={{ fontSize: '12px', fontWeight: '500', color: '#92400e', margin: '0 0 4px' }}>YOUR ANSWER</p>
                  <p style={{ fontSize: '13px', color: '#374151', margin: 0 }}>{r.answer}</p>
                </div>
                <div style={{ padding: '12px 16px' }}>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#374151', margin: '0 0 8px' }}>FEEDBACK</p>
                  <div style={{ fontSize: '13px', color: '#1f2937', lineHeight: '1.6' }}>
                    <span dangerouslySetInnerHTML={{ __html: renderMarkdown(r.feedback) }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => { setScreen('setup'); setResults([]); setQuestions([]); setAnswers([]); autoSubmitRef.current = false; }}
              style={{ flex: 1, background: '#2563eb', color: 'white', border: 'none', borderRadius: '10px', padding: '12px', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}>
              Try again
            </button>
            <button onClick={() => router.push('/dashboard')}
              style={{ flex: 1, background: 'none', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px', fontSize: '14px', color: '#374151', cursor: 'pointer' }}>
              Back to dashboard
            </button>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
