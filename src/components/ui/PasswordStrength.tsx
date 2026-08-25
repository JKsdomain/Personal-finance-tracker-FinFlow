'use client';

import React, { useMemo } from 'react';

interface PasswordStrengthProps {
  password: string;
}

function getStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: '', color: '' };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score: 1, label: 'Weak', color: 'var(--color-danger)' };
  if (score <= 3) return { score: 2, label: 'Fair', color: 'var(--color-warning)' };
  if (score <= 4) return { score: 3, label: 'Good', color: '#3B82F6' };
  return { score: 4, label: 'Strong', color: 'var(--color-success)' };
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = useMemo(() => getStrength(password), [password]);
  if (!password) return null;

  return (
    <div className="password-strength">
      <div className="password-strength-bars">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className="password-strength-bar"
            style={{
              background: level <= strength.score ? strength.color : 'var(--color-border)',
              transition: 'background 200ms ease',
            }}
          />
        ))}
      </div>
      <span className="password-strength-label" style={{ color: strength.color }}>
        {strength.label}
      </span>
    </div>
  );
}

export function PasswordRequirements({ password }: { password: string }) {
  const requirements = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', met: /[a-z]/.test(password) },
    { label: 'One number', met: /[0-9]/.test(password) },
    { label: 'One special character', met: /[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <ul className="password-requirements" aria-label="Password requirements">
      {requirements.map((req) => (
        <li
          key={req.label}
          className={`password-requirement ${req.met ? 'met' : ''}`}
          aria-checked={req.met}
        >
          <span className="password-req-icon">{req.met ? '✓' : '○'}</span>
          {req.label}
        </li>
      ))}
    </ul>
  );
}
