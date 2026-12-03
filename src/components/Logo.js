import React from 'react';

/** Trender mark: an orange tile with a playlist + note glyph. */
export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox='0 0 32 32' aria-hidden='true'>
      <rect width='32' height='32' rx='9' fill='#ff7a1a' />
      <g fill='#0b0b0b'>
        <rect x='7' y='9' width='11' height='2.4' rx='1.2' />
        <rect x='7' y='14' width='11' height='2.4' rx='1.2' />
        <rect x='7' y='19' width='7' height='2.4' rx='1.2' />
        <rect x='21.2' y='8' width='2.4' height='12.5' rx='1.2' />
        <ellipse cx='19.6' cy='21.4' rx='3.4' ry='2.7' />
        <path d='M23.6 8c2.4 0.6 3.6 2.2 3.6 4.4-1.1-1.2-2.2-1.6-3.6-1.6z' />
      </g>
    </svg>
  );
}
