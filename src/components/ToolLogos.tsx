import React from 'react';

interface LogoProps {
  type: 'claude' | 'copilot' | 'google' | 'cursor' | 'devin';
}

export const ToolLogo: React.FC<LogoProps> = ({ type }) => {
  if (type === 'claude') {
    return (
      <img src="/claude.webp" alt="Claude Code" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '12%' }} />
    );
  }

  if (type === 'google') {
    return (
      <img src="/antigravity.webp" alt="Google Antigravity" style={{ width: '80%', height: '80%', objectFit: 'contain' }} />
    );
  }

  if (type === 'cursor') {
    return (
      <img src="/cursor.png" alt="Cursor" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
    );
  }

  if (type === 'devin') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <path d="M9 9l-3 3 3 3" />
        <path d="M15 15l3-3-3-3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21.03C9.5 20.8 9.5 20.14 9.5 19.31C6.73 19.91 6.14 18.04 6.14 18.04C5.68 16.87 5.03 16.56 5.03 16.56C4.12 15.94 5.1 15.96 5.1 15.96C6.1 16.03 6.63 16.99 6.63 16.99C7.5 18.5 8.92 18.06 9.47 17.81C9.56 17.18 9.81 16.75 10.08 16.5C7.86 16.25 5.53 15.39 5.53 11.55C5.53 10.46 5.92 9.57 6.56 8.87C6.46 8.62 6.12 7.6 6.66 6.24C6.66 6.24 7.5 5.97 9.4 7.26C10.2 7.04 11.05 6.93 11.9 6.93C12.75 6.93 13.6 7.04 14.4 7.26C16.3 5.97 17.14 6.24 17.14 6.24C17.68 7.6 17.34 8.62 17.24 8.87C17.88 9.57 18.27 10.46 18.27 11.55C18.27 15.4 15.93 16.25 13.7 16.5C14.06 16.81 14.38 17.43 14.38 18.38C14.38 19.74 14.37 20.83 14.37 21.03C14.37 21.27 14.53 21.59 15.04 21.49C19.01 20.16 21.88 16.42 21.88 12C21.88 6.48 17.45 2 12 2Z" />
    </svg>
  );
};
