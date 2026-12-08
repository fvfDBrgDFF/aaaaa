'use client';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function UpgradePage() {
  const router = useRouter();

  return (
    <>
      <Sidebar />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 24px 48px' }}>
        <div style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎓</div>
          <h1 style={{ fontSize: '28px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>Upgrade to AceLevel Pro</h1>
          <p style={{ color: '#6b7280', fontSize: '16px', marginBottom: '32px' }}>Unlimited questions every day — less than one hour of private tutoring</p>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', marginBottom: '24px', textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <span style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>Pro Plan</span>
              <div>
                <span style={{ fontSize: '28px', fontWeight: '700', color: '#2563eb' }}>£7.99</span>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>/month</span>
              </div>
            </div>
            {[
              'Unlimited questions every day',
              'All exam boards — OCR, AQA, Edexcel',
              'All subjects',
              'Mark scheme feedback on your answers',
              'Mark Scheme Analyzer',
              'Timed Exam Simulator',
              'Weakness Tracker',
              'Cancel anytime',
            ].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <span style={{ color: '#16a34a' }}>✓</span>
                <span style={{ fontSize: '14px', color: '#374151' }}>{f}</span>
              </div>
            ))}
          </div>

          <a
            href="https://buy.stripe.com/bJe4gzb5B6AX2sx92g5EY00"
            style={{ display: 'block', background: '#2563eb', color: 'white', padding: '14px 24px', borderRadius: '12px', fontSize: '16px', fontWeight: '500', textDecoration: 'none', marginBottom: '12px' }}
          >
            Pay £7.99/month →
          </a>

          <button
            onClick={() => router.push('/dashboard')}
            style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '14px', cursor: 'pointer' }}
          >
            ← Back to dashboard
          </button>

          <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '16px' }}>Secure payment powered by Stripe. Cancel anytime.</p>
        </div>
      </div>
      </div>
    </>
  );
}
