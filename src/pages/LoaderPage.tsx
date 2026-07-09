import React, { useEffect, useState } from 'react';
import { Logo } from '../components/Logo';
import { useAppStore } from '../store/useAppStore';

export const LoaderPage: React.FC = () => {
  const setScreen = useAppStore((state) => state.setScreen);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Progress bar animation
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 4;
      });
    }, 100);

    // Navigate to language page after 3.5s
    const timeout = setTimeout(() => {
      setScreen('language');
    }, 3500);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [setScreen]);

  return (
    <div 
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        padding: '24px',
        position: 'relative'
      }}
    >
      {/* Decorative rural circle background glow */}
      <div 
        style={{
          position: 'absolute',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          background: 'rgba(30, 92, 73, 0.04)',
          filter: 'blur(30px)',
          zIndex: 0
        }}
      />

      {/* Main Content */}
      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <div style={{ animation: 'logoPulse 2.5s infinite ease-in-out' }}>
          <Logo size={250} animate={true} />
        </div>
        
        {/* Welcome Text */}
        <div style={{ textAlign: 'center', marginTop: '10px' }}>
          <h1 
            style={{ 
              fontFamily: 'var(--font-title)', 
              fontSize: '26px', 
              fontWeight: '800', 
              color: 'var(--primary)',
              letterSpacing: '-0.5px',
              marginBottom: '4px'
            }}
          >
            Gaonix
          </h1>
          <p 
            style={{ 
              fontSize: '14px', 
              color: 'var(--text-gray)', 
              fontWeight: '500',
              fontStyle: 'italic'
            }}
          >
            Apne Gaon Me Shahri Swad ✨
          </p>
        </div>
      </div>

      {/* Progress Loader Bar */}
      <div 
        style={{
          position: 'absolute',
          bottom: '80px',
          width: '60%',
          height: '6px',
          background: 'rgba(0, 0, 0, 0.05)',
          borderRadius: '10px',
          overflow: 'hidden',
          zIndex: 1
        }}
      >
        <div 
          style={{
            width: `${progress}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%)',
            borderRadius: '10px',
            transition: 'width 0.1s linear'
          }}
        />
      </div>

      {/* Tagline footer */}
      <div 
        style={{
          position: 'absolute',
          bottom: '30px',
          fontSize: '11px',
          color: 'var(--text-gray)',
          fontWeight: '500',
          letterSpacing: '1px',
          textTransform: 'uppercase'
        }}
      >
        100% Rural Food Delivery
      </div>
    </div>
  );
};
