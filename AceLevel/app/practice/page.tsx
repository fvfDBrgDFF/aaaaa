'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'];
const SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology'];

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^## (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^# (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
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

export default function PracticePage() {
  const router = useRouter();
  const supabase = createClient();

  const [userEmail, setUserEmail] = useState('');
  const [examBoard, setExamBoard] = useState('OCR');
  const [subject, setSubject] = useState('Biology');
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [langFeedback, setLangFeedback] = useState('');
  const [generatingQ, setGeneratingQ] = useState(false);
  const [markingA, setMarkingA] = useState(false);
  const [checkingLang, setCheckingLang] = useState(false);
  const [userId, setUserId] = useState('');

  const [showDecoder, setShowDecoder] = useState(false);
  const [decoderQuestion, setDecoderQuestion] = useState('');
  const [decoderResult, setDecoderResult] = useState('');
  const [decoderLoading, setDecoderLoading] = useState(false);

  const [questionImage, setQuestionImage] = useState<File | null>(null);
  const [questionPreview, setQuestionPreview] = useState<string | null>(null);
  const [answerImage, setAnswerImage] = useState<File | null>(null);
  const [answerPreview, setAnswerPreview] = useState<string | null>(null);

  const questionFileRef = useRef<HTMLInputElement>(null);
  const answerFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return; }
      setUserId(user.id);
      setUserEmail(user.email ?? '');
    });
  }, []);

  const handleQuestionImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (questionPreview) URL.revokeObjectURL(questionPreview);
    setQuestionImage(file);
    setQuestionPreview(URL.createObjectURL(file));
  };

  const removeQuestionImage = () => {
    if (questionPreview) URL.revokeObjectURL(questionPreview);
    setQuestionImage(null);
    setQuestionPreview(null);
    if (questionFileRef.current) questionFileRef.current.value = '';
  };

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

  const generateQuestion = async () => {
    setGeneratingQ(true);
    setQuestion('');
    setAnswer('');
    setFeedback('');
    setLangFeedback('');
    removeAnswerImage();

    try {
      if (questionImage) {
        const base64 = await toBase64(questionImage);
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: 'Extract and display the exam question from this image. Give only the question text and mark allocation, nothing else.',
            examBoard, subject, topic: topic || subject, userId,
            imageBase64: base64,
            imageMediaType: questionImage.type,
          }),
        });
        const data = await res.json();
        setQuestion(data.reply);
      } else {
        if (!topic.trim()) { alert('Please enter a topic first'); setGeneratingQ(false); return; }
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `Generate one exam-style question about "${topic}" for ${examBoard} ${subject} A-Level. Include the mark allocation e.g. [4 marks]. Give only the question itself, nothing else.`,
            examBoard, subject, topic, userId,
          }),
        });
        const data = await res.json();
        setQuestion(data.reply);
      }
    } catch { setQuestion('Error generating question. Please try again.'); }
    finally { setGeneratingQ(false); }
  };

  const markAnswer = async () => {
    if (!answer.trim() && !answerImage) { alert('Please write your answer or upload a photo first'); return; }
    setMarkingA(true);
    setFeedback('');
    setLangFeedback('');

    try {
      const answerText = answer.trim()
        ? (answerImage ? `${answer.trim()} [See also uploaded handwritten answer image]` : answer.trim())
        : '[See uploaded handwritten answer image]';

      let imgBase64: string | undefined;
      let imgMediaType: string | undefined;
      if (answerImage) {
        imgBase64 = await toBase64(answerImage);
        imgMediaType = answerImage.type;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `The exam question was: "${question}"\n\nmark this answer: ${answerText}`,
          examBoard, subject, topic, userId,
          ...(imgBase64 && { imageBase64: imgBase64, imageMediaType: imgMediaType }),
        }),
      });
      const data = await res.json();
      setFeedback(data.reply);
    } catch { setFeedback('Error marking answer. Please try again.'); }
    finally { setMarkingA(false); }

    if (answer.trim()) {
      setCheckingLang(true);
      try {
        const res2 = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `Check this student answer for A-Level language errors. For ${examBoard} ${subject}, list: 1) Any informal or imprecise words used and the correct technical term required 2) Any missing subject-specific terminology that would score marks 3) Any phrases that would NOT be accepted in a mark scheme and what to write instead. If the language is perfect, say so. Student answer: ${answer}`,
            examBoard, subject, topic, userId,
          }),
        });
        const data2 = await res2.json();
        setLangFeedback(data2.reply);
      } catch { setLangFeedback('Error checking language. Please try again.'); }
      finally { setCheckingLang(false); }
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
    } catch { setDecoderResult('Error decoding question. Please try again.'); }
    finally { setDecoderLoading(false); }
  };

  const handleNextQuestion = () => {
    removeQuestionImage();
    generateQuestion();
  };

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>✏️ Practice Mode</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '28px' }}>Generate an exam question, write your answer, get it marked instantly</p>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <select value={examBoard} onChange={e => setExamBoard(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white' }}>
            {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={subject} onChange={e => setSubject(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', background: 'white' }}>
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="text" value={topic} onChange={e => setTopic(e.target.value)} placeholder="Topic (e.g. Photosynthesis)"
            style={{ flex: 1, minWidth: '180px', border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '14px' }} />
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <button onClick={generateQuestion} disabled={generatingQ}
            style={{ background: generatingQ ? '#93c5fd' : '#2563eb', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 20px', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}>
            {generatingQ ? 'Generating...' : '🎲 Generate question'}
          </button>
          <button onClick={() => setShowDecoder(p => !p)}
            style={{ background: showDecoder ? '#eff6ff' : 'none', border: '1px solid #d1d5db', borderRadius: '10px', padding: '10px 20px', fontSize: '14px', color: showDecoder ? '#2563eb' : '#6b7280', cursor: 'pointer', fontWeight: showDecoder ? '500' : '400' }}>
            🔍 Decode this question
          </button>
        </div>

        {showDecoder && (
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>COMMAND WORD DECODER</p>
            <div style={{ display: 'flex', gap: '8px', marginBottom: decoderResult ? '10px' : '0' }}>
              <input type="text" value={decoderQuestion} onChange={e => setDecoderQuestion(e.target.value)}
                placeholder="Paste your exam question here..."
                style={{ flex: 1, border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', fontSize: '13px' }} />
              <button onClick={decodeQuestion} disabled={decoderLoading}
                style={{ background: decoderLoading ? '#93c5fd' : '#2563eb', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {decoderLoading ? '...' : 'Decode'}
              </button>
            </div>
            {decoderResult && (
              <div style={{ fontSize: '13px', color: '#1f2937', lineHeight: '1.7' }}>
                <span dangerouslySetInnerHTML={{ __html: renderMarkdown(decoderResult) }} />
              </div>
            )}
          </div>
        )}

        {/* Load question from paper — above question display */}
        <input type="file" ref={questionFileRef} onChange={handleQuestionImageSelect} accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} />
        {questionPreview ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', marginBottom: '16px' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={questionPreview} alt="Question paper" style={{ width: '72px', height: '56px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e5e7eb', display: 'block' }} />
              <button onClick={removeQuestionImage} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '18px', height: '18px', borderRadius: '50%', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>×</button>
            </div>
            <div>
              <p style={{ fontSize: '13px', fontWeight: '500', color: '#374151', margin: '0 0 2px' }}>Question paper loaded</p>
              <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>Click &quot;Generate question&quot; to extract the question from this image</p>
            </div>
          </div>
        ) : (
          <button
            onClick={() => questionFileRef.current?.click()}
            style={{ background: 'none', border: '1px dashed #d1d5db', borderRadius: '10px', padding: '10px 18px', fontSize: '13px', color: '#6b7280', cursor: 'pointer', marginBottom: '16px', width: '100%', textAlign: 'left' }}
          >
            📄 Load question from paper
          </button>
        )}

        {question && (
          <div style={{ marginBottom: '24px' }}>
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#0369a1', marginBottom: '8px' }}>EXAM QUESTION</p>
              <p style={{ fontSize: '15px', color: '#1f2937', lineHeight: '1.6', margin: 0 }}>{question}</p>
            </div>

            {/* Upload handwritten answer — below question, above textarea */}
            <input type="file" ref={answerFileRef} onChange={handleAnswerImageSelect} accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} />
            {answerPreview ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '10px' }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={answerPreview} alt="Handwritten answer" style={{ width: '64px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e5e7eb', display: 'block' }} />
                  <button onClick={removeAnswerImage} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '18px', height: '18px', borderRadius: '50%', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>×</button>
                </div>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: '500', color: '#15803d', margin: '0 0 2px' }}>Handwritten answer uploaded</p>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>You can also add typed notes below</p>
                </div>
              </div>
            ) : (
              <button
                onClick={() => answerFileRef.current?.click()}
                style={{ background: 'none', border: '1px dashed #d1d5db', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', color: '#6b7280', cursor: 'pointer', marginBottom: '8px' }}
              >
                📎 Upload handwritten answer
              </button>
            )}

            <p style={{ fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              {answerImage ? 'Add typed notes (optional):' : 'Your answer:'}
            </p>
            <textarea value={answer} onChange={e => setAnswer(e.target.value)}
              placeholder={answerImage ? 'Add any typed notes to go with your image...' : 'Write your answer here...'}
              style={{ width: '100%', minHeight: '120px', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px', fontSize: '14px', lineHeight: '1.6', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif' }}
            />

            <button onClick={markAnswer} disabled={markingA || (!answer.trim() && !answerImage)}
              style={{ background: markingA ? '#86efac' : '#16a34a', color: 'white', border: 'none', borderRadius: '10px', padding: '12px 24px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', marginTop: '12px' }}>
              {markingA ? 'Marking...' : '✅ Mark my answer'}
            </button>
          </div>
        )}

        {feedback && (
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginTop: '16px' }}>
            <p style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>MARK SCHEME FEEDBACK</p>
            <div style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.7' }}>
              <span dangerouslySetInnerHTML={{ __html: renderMarkdown(feedback) }} />
            </div>
          </div>
        )}

        {(langFeedback || checkingLang) && (
          <div style={{ background: '#fdf4ff', border: '1px solid #e9d5ff', borderRadius: '12px', padding: '20px', marginTop: '12px' }}>
            <p style={{ fontSize: '13px', fontWeight: '600', color: '#7c3aed', marginBottom: '12px' }}>🔤 LANGUAGE CHECK</p>
            {checkingLang && !langFeedback ? (
              <p style={{ fontSize: '14px', color: '#9ca3af' }}>Checking language...</p>
            ) : (
              <div style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.7' }}>
                <span dangerouslySetInnerHTML={{ __html: renderMarkdown(langFeedback) }} />
              </div>
            )}
          </div>
        )}

        {feedback && (
          <button onClick={handleNextQuestion} style={{ background: 'none', border: '1px solid #d1d5db', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', color: '#374151', marginTop: '16px' }}>
            Next question →
          </button>
        )}
      </div>
      </div>
    </>
  );
}
