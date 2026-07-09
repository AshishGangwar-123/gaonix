import React from 'react';
import logoImg from '../logo_clean.png';

interface LogoProps {
  className?: string;
  size?: number;
  animate?: boolean; // Kept for interface compatibility
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 200 }) => {
  return (
    <div 
      className={`logo-wrapper ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden'
      }}
    >
      <img 
        src={logoImg} 
        alt="Gaonix Logo" 
        style={{ 
          width: size, 
          height: 'auto',
          maxHeight: '100%',
          objectFit: 'contain',
          display: 'block'
        }} 
      />
    </div>
  );
};
