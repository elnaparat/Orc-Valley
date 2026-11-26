import React from 'react';
import { ToolId } from '../game/types';

export function ToolSvgIcon({ id, className = 'w-7 h-7' }: { id: ToolId; className?: string }) {
  switch (id) {
    case 'sword':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19.5 3.5L20.5 4.5L19.5 8.5L10.5 17.5L6.5 13.5L15.5 4.5L19.5 3.5Z" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18.5 4.5L9.5 13.5" stroke="#f8fafc" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M5 12L12 19" stroke="#d97706" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M4.5 16.5L7.5 19.5L4.5 21L3 19.5L4.5 16.5Z" fill="#92400e" stroke="#1e293b" strokeWidth="1.5" />
        </svg>
      );
    case 'hoe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L15 9" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12 6L19 6L20 11L15 11L12 6Z" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13.5 7.5H18" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'watering_can':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="6" y="10" width="10" height="9" rx="2" fill="#38bdf8" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M16 14L21 9L22 10L16 17" fill="#0284c7" stroke="#1e293b" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7 10V7C7 5.8 8 5 9.5 5H12.5C14 5 15 5.8 15 7V10" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="9.5" cy="13.5" r="1.2" fill="#e0f2fe" />
        </svg>
      );
    case 'axe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L16 8" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12 5C15 4 19 6 20 9C18 11 16 12 13 11L12 5Z" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18.5 7.5C17.8 9 16.5 10 15 10.2" stroke="#f8fafc" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'pickaxe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L16 8" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M10 5C14 4 19 9 20 13C17 11 13 7 10 5Z" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'seed_parsnip':
    case 'seed_pumpkin':
    case 'seed_sunberry': {
      const bagColor =
        id === 'seed_parsnip' ? '#eab308' : id === 'seed_pumpkin' ? '#ea580c' : '#f59e0b';
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 8L9 5H15L17 8V18C17 19.1 16.1 20 15 20H9C7.9 20 7 19.1 7 18V8Z" fill="#d6c5a3" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="12" cy="13.5" r="3.4" fill={bagColor} stroke="#1e293b" strokeWidth="1.4" />
          <path d="M12 9.5V11" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    case 'crop_parsnip':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 4C10 6 9 8 12 9C15 8 14 6 12 4Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          <path d="M9 9H15L13 20C12.5 21 11.5 21 11 20L9 9Z" fill="#fef08a" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'crop_pumpkin':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 5V8" stroke="#15803d" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="12" cy="14" rx="7" ry="5.5" fill="#ea580c" stroke="#1e293b" strokeWidth="1.8" />
          <ellipse cx="12" cy="14" rx="3.5" ry="5.5" fill="#f97316" stroke="#1e293b" strokeWidth="1.4" />
        </svg>
      );
    case 'crop_sunberry':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 4L14 7H10L12 4Z" fill="#16a34a" />
          <circle cx="12" cy="14" r="6" fill="#f59e0b" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="10" cy="12" r="1.5" fill="#fef3c7" />
        </svg>
      );
    case 'wood_fence':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 7L8 4L10 7V19H6V7Z" fill="#b45309" stroke="#1e293b" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M14 7L16 4L18 7V19H14V7Z" fill="#b45309" stroke="#1e293b" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="4" y="10" width="16" height="2.8" rx="1" fill="#d97706" stroke="#1e293b" strokeWidth="1.4" />
          <rect x="4" y="15" width="16" height="2.8" rx="1" fill="#d97706" stroke="#1e293b" strokeWidth="1.4" />
        </svg>
      );
    case 'orc_tusk':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 18C6 12 10 6 17 4C16 10 14 15 11 19L7 18Z" fill="#fef9c3" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.5 16.5L11.5 18" stroke="#b91c1c" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function VitalityHeartIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  const fill = state === 'full' ? '#ef4444' : state === 'half' ? '#f97316' : '#292018';
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none">
      <path
        d="M12 20.5C12 20.5 4 14.8 4 9.2C4 6.4 6.2 4.5 8.8 4.5C10.4 4.5 11.5 5.3 12 6.4C12.5 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.4 20 9.2C20 14.8 12 20.5 12 20.5Z"
        fill={fill}
        stroke="#1c130c"
        strokeWidth="2"
      />
      {state !== 'empty' && (
        <circle cx="8.2" cy="8.2" r="1.3" fill="#fecaca" />
      )}
    </svg>
  );
}
