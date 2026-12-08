'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'];
const SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology'];

interface MarkPoint {
  text: string;
  status: 'awarded' | 'missed' | 'partial';
  score: number;
}

function parseAnalysis(raw: string): { points: MarkPoint[]; summary: string } {
  const lines = raw.split('\n').filter(l => l.trim());
  const points: MarkPoint[] = [];
  const summaryLines: string[] = [];
  let inSummary = false;

  for (const line of lines) {
    const awarded = /AWARDED\s*\[1\]/i.test(line);
    const missed = /MISSED\s*\[0\]/i.test(line);
    const partial = /PARTIAL\s*\[0\.5\]/i.test(line);

    if (awarded || missed || partial) {
      points.push({
        text: line.replace(/AWARDED\s*\[1\]/i, '').replace(/MISSED\s*\[0\]/i, '').replace(/PARTIAL\s*\[0\.5\]/i, '').replace(/^[-•*\d.]+\s*/, '').trim(),
        status: awarded ? 'awarded' : missed ? 'missed' : 'partial',
        score: awarded ? 1 : missed ? 0 : 0.5,
      });
    } else if (/^(total|done well|improve|examiner)/i.test(line.trim()) || inSummary) {
      inSummary = true;
      summaryLines.push(line);
    }
  }

  return { points, summary: summaryLines.join('\n') || raw };
}

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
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

type InputMode = 'type' | 'upload';

export default function AnalyzePage() {
  const router = useRouter();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState('');
  const [examBoard, setExamBoard] = useState('OCR');
  const [subject, setSubject] = useState('Biology');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [markScheme, setMarkScheme] = useState('');
  const [loading, setLoading] = useState(false);
  const [rawResult, setRawResult] = useState('');
  const [parsed, setParsed] = useState<{ points: MarkPoint[]; summary: string } | null>(null);

  const [answerMode, setAnswerMode] = useState<InputMode>('type');
  const [markSchemeMode, setMarkSchemeMode] = useState<InputMode>('type');
  const [answerImage, setAnswerImage] = useState<File | null>(null);
  const [answerPreview, setAnswerPreview] = useState<string | null>(null);
  const [markSchemeImage, setMarkSchemeImage] = useState<File | null>(null);
  const [markSchemePreview, setMarkSchemePreview] = useState<string | null>(null);

  const answerFileRef = useRef<HTMLInputElement>(null);
  const markSchemeFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return; }
      setUserEmail(user.email ?? '');
    });
  }, []);

  const handleAnswerImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (answerPreview) URL.revokeObjectURL(answerPreview);
    setAnswerImage(file);
    setAnswerPreview(URL.createObjectURL(file));
  };

  const removeAnswerImage = () => {
    if (answerPreview) URL.revokeObjectURL(answerPreview);
    setAnswerImage(null);
    setAnswerPreview(null);
    if (answerFileRef.current) answerFileRef.current.value = '';
  };

  const handleMarkSchemeImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (markSchemePreview) URL.revokeObjectURL(markSchemePreview);
    setMarkSchemeImage(file);
    setMarkSchemePreview(URL.createObjectURL(file));
  };

  const removeMarkSchemeImage = () => {
    if (markSchemePreview) URL.revokeObjectURL(markSchemePreview);
    setMarkSchemeImage(null);
    setMarkSchemePreview(null);
    if (markSchemeFileRef.current) markSchemeFileRef.current.value = '';
  };

  const analyze = async () => {
    const hasAnswer = answerMode === 'type' ? studentAnswer.trim().length > 0 : answerImage !== null;
    const hasMSc = markSchemeMode === 'type' ? markScheme.trim().length > 0 : markSchemeImage !== null;

    if (!hasAnswer || !hasMSc) {
      alert('Please fill in both your answer and the mark scheme.');
      return;
    }

    setLoading(true);
    setRawResult('');
    setParsed(null);

    try {
      const bothImages = answerMode === 'upload' && !!answerImage && markSchemeMode === 'upload' && !!markSchemeImage;
      const answerRef = answerMode === 'upload' && answerImage
        ? (bothImages ? 'the first uploaded image' : 'the uploaded image')
        : studentAnswer;
      const msRef = markSchemeMode === 'upload' && markSchemeImage
        ? (bothImages ? 'the second uploaded image' : 'the uploaded image')
        : markScheme;

      const prompt = `Analyze this student answer against the mark scheme. Go through each mark scheme point one by one. Mark each point as: AWARDED [1] if clearly covered, MISSED [0] if absent, or PARTIAL [0.5] if vaguely mentioned. Then give: Total mark X/Y, Top 2 things done well, Top 2 things to improve, One sentence of examiner advice. Student answer: ${answerRef}. Mark scheme: ${msRef}. Subject: ${subject}. Exam board: ${examBoard}.`;

      const imagesArr: { base64: string; mediaType: string }[] = [];
      if (answerMode === 'upload' && answerImage) {
        imagesArr.push({ base64: await toBase64(answerImage), mediaType: answerImage.type });
      }
      if (markSchemeMode === 'upload' && markSchemeImage) {
        imagesArr.push({ base64: await toBase64(markSchemeImage), mediaType: markSchemeImage.type });
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bodyObj: Record<string, any> = { message: prompt, examBoard, subject, topic: 'Mark scheme analysis' };
      if (imagesArr.length > 1) {
        bodyObj.images = imagesArr;
      } else if (imagesArr.length === 1) {
        bodyObj.imageBase64 = imagesArr[0].base64;
        bodyObj.imageMediaType = imagesArr[0].mediaType;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj),
      });
      const data = await res.json();
      setRawResult(data.reply);
      setParsed(parseAnalysis(data.reply));
    } catch {
      setRawResult('Error analyzing answer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusColor = (s: MarkPoint['status']) =>
    s === 'awarded' ? '#16a34a' : s === 'missed' ? '#dc2626' : '#d97706';
  const statusBg = (s: MarkPoint['status']) =>
    s === 'awarded' ? '#f0fdf4' : s === 'missed' ? '#fef2f2' : '#fffbeb';
  const statusBorder = (s: MarkPoint['status']) =>
    s === 'awarded' ? '#bbf7d0' : s === 'missed' ? '#fecaca' : '#fde68a';
  const statusLabel = (s: MarkPoint['status']) =>
    s === 'awarded' ? '✓ AWARDED [1]' : s === 'missed' ? '✗ MISSED [0]' : '~ PARTIAL [0.5]';

  const toggleBtnStyle = (active: boolean): React.CSSProperties => ({
    background: active ? '#eff6ff' : 'none',
    color: active ? '#2563eb' : '#6b7280',
    border: `1px solid ${active ? '#bfdbfe' : '#d1d5db'}`,
    borderRadius: '6px',
    padding: '4px 12px',
    fontSize: '12px',
    fontWeight: active ? '500' : '400',
    cursor: 'pointer',
  });

  const uploadAreaStyle: React.CSSProperties = {
    minHeight: '200px',
    border: '2px dashed #d1d5db',
    borderRadius: '10px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    cursor: 'pointer',
    background: '#fafafa',
  };

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>📊 Mark Scheme Analyzer</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '28px' }}>Paste or upload your answer and mark scheme — get point-by-point analysis</p>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <select value={examBoard} onChange={e => setExamBoard(e.target.value)}
            style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white' }}>
            {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={subject} onChange={e => setSubject(e.target.value)}
            style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white' }}>
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          {/* Answer panel */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '500', color: '#374151' }}>Your answer</label>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button style={toggleBtnStyle(answerMode === 'type')} onClick={() => setAnswerMode('type')}>Type answer</button>
                <button style={toggleBtnStyle(answerMode === 'upload')} onClick={() => setAnswerMode('upload')}>Upload photo</button>
              </div>
            </div>
            <input type="file" ref={answerFileRef} onChange={handleAnswerImageSelect} accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} />
            {answerMode === 'type' ? (
              <textarea
                value={studentAnswer}
                onChange={e => setStudentAnswer(e.target.value)}
                placeholder="Paste your answer here..."
                style={{ width: '100%', minHeight: '200px', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px', fontSize: '14px', lineHeight: '1.6', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif' }}
              />
            ) : answerPreview ? (
              <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={answerPreview} alt="Answer" style={{ width: '100%', minHeight: '200px', objectFit: 'contain', borderRadius: '10px', border: '1px solid #e5e7eb', background: '#f9fafb', display: 'block' }} />
                <button onClick={removeAnswerImage} style={{ position: 'absolute', top: '8px', right: '8px', width: '24px', height: '24px', borderRadius: '50%', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>×</button>
              </div>
            ) : (
              <div style={uploadAreaStyle} onClick={() => answerFileRef.current?.click()}>
                <span style={{ fontSize: '28px' }}>📷</span>
                <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Choose photo</span>
                <span style={{ fontSize: '12px', color: '#9ca3af' }}>JPEG, PNG, WebP, GIF</span>
              </div>
            )}
          </div>

          {/* Mark scheme panel */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '500', color: '#374151' }}>Mark scheme</label>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button style={toggleBtnStyle(markSchemeMode === 'type')} onClick={() => setMarkSchemeMode('type')}>Type mark scheme</button>
                <button style={toggleBtnStyle(markSchemeMode === 'upload')} onClick={() => setMarkSchemeMode('upload')}>Upload photo</button>
              </div>
            </div>
            <input type="file" ref={markSchemeFileRef} onChange={handleMarkSchemeImageSelect} accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} />
            {markSchemeMode === 'type' ? (
              <textarea
                value={markScheme}
                onChange={e => setMarkScheme(e.target.value)}
                placeholder="Paste the mark scheme here..."
                style={{ width: '100%', minHeight: '200px', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px', fontSize: '14px', lineHeight: '1.6', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif' }}
              />
            ) : markSchemePreview ? (
              <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={markSchemePreview} alt="Mark scheme" style={{ width: '100%', minHeight: '200px', objectFit: 'contain', borderRadius: '10px', border: '1px solid #e5e7eb', background: '#f9fafb', display: 'block' }} />
                <button onClick={removeMarkSchemeImage} style={{ position: 'absolute', top: '8px', right: '8px', width: '24px', height: '24px', borderRadius: '50%', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>×</button>
              </div>
            ) : (
              <div style={uploadAreaStyle} onClick={() => markSchemeFileRef.current?.click()}>
                <span style={{ fontSize: '28px' }}>📷</span>
                <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Choose photo</span>
                <span style={{ fontSize: '12px', color: '#9ca3af' }}>JPEG, PNG, WebP, GIF</span>
              </div>
            )}
          </div>
        </div>

        <button onClick={analyze} disabled={loading}
          style={{ background: loading ? '#93c5fd' : '#2563eb', color: 'white', border: 'none', borderRadius: '10px', padding: '12px 28px', fontSize: '14px', fontWeight: '500', cursor: loading ? 'default' : 'pointer', marginBottom: '28px' }}>
          {loading ? 'Analyzing...' : '📊 Analyze my answer'}
        </button>

        {parsed && parsed.points.length > 0 && (
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '12px' }}>Point-by-point breakdown</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {parsed.points.map((pt, i) => (
                <div key={i} style={{ background: statusBg(pt.status), border: `1px solid ${statusBorder(pt.status)}`, borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: statusColor(pt.status), whiteSpace: 'nowrap', paddingTop: '1px' }}>{statusLabel(pt.status)}</span>
                  <span style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.5' }}>{pt.text}</span>
                </div>
              ))}
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>Summary</h3>
              <div style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.7' }}>
                <span dangerouslySetInnerHTML={{ __html: renderMarkdown(parsed.summary) }} />
              </div>
            </div>
          </div>
        )}

        {rawResult && (!parsed || parsed.points.length === 0) && (
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
            <div style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.7' }}>
              <span dangerouslySetInnerHTML={{ __html: renderMarkdown(rawResult) }} />
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  );
}
