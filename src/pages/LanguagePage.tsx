import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Globe, ArrowRight } from 'lucide-react';
import { Logo } from '../components/Logo';

export const LanguagePage: React.FC = () => {
  const setLanguage = useAppStore((state) => state.setLanguage);
  const setScreen = useAppStore((state) => state.setScreen);
  const [selected, setSelected] = useState<'en' | 'hi'>('hi');

  const handleProceed = () => {
    setLanguage(selected);
    setScreen('main');
  };

  return (
    <div 
      className="animate-fade-in"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-light)',
        overflowY: 'auto',
      }}
    >
      {/* Scrollable content that grows to fill space */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center',
        padding: '24px 20px 16px 20px',
        minHeight: 0,
      }}>
        {/* Header section */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Logo size={120} animate={false} />
          
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '22px', fontWeight: '800', color: 'var(--text-dark)' }}>
              अपनी भाषा चुनें
            </h2>
            <p style={{ fontSize: '15px', color: 'var(--text-gray)', marginTop: '4px', fontWeight: '500' }}>
              Choose Your Language
            </p>
          </div>
        </div>

        {/* Language Options Container */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '24px' }}>
          {/* Hindi Box */}
          <div 
            onClick={() => setSelected('hi')}
            style={{
              background: 'var(--bg-card)',
              border: selected === 'hi' ? '2.5px solid var(--primary)' : '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              cursor: 'pointer',
              boxShadow: selected === 'hi' ? 'var(--shadow-md)' : 'var(--shadow-sm)',
              transform: selected === 'hi' ? 'scale(1.02)' : 'scale(1)',
              transition: 'var(--transition-fast)'
            }}
          >
            <div 
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: selected === 'hi' ? 'rgba(30, 92, 73, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: selected === 'hi' ? 'var(--primary)' : 'var(--text-gray)',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: '20px', fontWeight: 'bold' }}>अ</span>
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: 'var(--text-dark)' }}>हिन्दी (Hindi)</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-gray)', marginTop: '2px' }}>हिंदी भाषा में इस्तेमाल करें</p>
            </div>
          </div>

          {/* English Box */}
          <div 
            onClick={() => setSelected('en')}
            style={{
              background: 'var(--bg-card)',
              border: selected === 'en' ? '2.5px solid var(--primary)' : '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              cursor: 'pointer',
              boxShadow: selected === 'en' ? 'var(--shadow-md)' : 'var(--shadow-sm)',
              transform: selected === 'en' ? 'scale(1.02)' : 'scale(1)',
              transition: 'var(--transition-fast)'
            }}
          >
            <div 
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: selected === 'en' ? 'rgba(30, 92, 73, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: selected === 'en' ? 'var(--primary)' : 'var(--text-gray)',
                flexShrink: 0,
              }}
            >
              <Globe size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: '700', color: 'var(--text-dark)' }}>English</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-gray)', marginTop: '2px' }}>Browse app in English</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Button - ALWAYS visible at bottom, never cut off */}
      <div style={{ padding: '12px 20px 24px 20px', flexShrink: 0 }}>
        <button 
          onClick={handleProceed}
          className="btn-primary"
          style={{
            width: '100%',
            padding: '16px',
            borderRadius: 'var(--radius-lg)',
            fontSize: '17px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <span>{selected === 'en' ? 'Continue' : 'आगे बढ़ें'}</span>
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};
