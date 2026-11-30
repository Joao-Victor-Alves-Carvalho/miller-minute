import type { CSSProperties } from 'react';
import type { Line } from '../lib/flavor';

/** Uma linha do tema do módulo: trechos em posição ímpar ficam em negrito. */
export function FlavorLine({ line, className = 'miller-line', style }: { line: Line; className?: string; style?: CSSProperties }) {
  return (
    <p className={className} style={style}>
      {line.emoji}{' '}
      {line.parts.map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>))}
    </p>
  );
}
