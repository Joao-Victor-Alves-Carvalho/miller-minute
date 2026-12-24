import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { ToolRow, type Tool } from '../components/ToolRow';
import { IconArrowLeft, IconX } from '../components/Icons';
import type { Item } from '../data/types';

interface Props {
  items: Item[];
  /** "Minhas frases" ou "Meus cartões". */
  title: string;
  /** Idioma estudado ("francês"); null em disciplinas de conceitos. */
  language: string | null;
  onAdd: (card: { en: string; pt: string; ex?: string; exPt?: string }) => void;
  onRemove: (id: string) => void;
  /** Outras formas de criar cartões (fila de frases, caixa de entrada, colar do caderno). */
  tools?: readonly Tool[];
  onBack: () => void;
}

/**
 * Cartões criados por você (vale para todos os módulos). Entram no planeta "Eco" e passam pela
 * mesma revisão espaçada e pelos mesmos formatos que o conteúdo pronto.
 */
export function Cards({ items, title, language, onAdd, onRemove, tools = [], onBack }: Props) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [ex, setEx] = useState('');
  const [flash, setFlash] = useState<string | null>(null);
  const frontLabel = language ? `Em ${language}` : 'Termo ou pergunta';
  const backLabel = language ? 'Tradução' : 'Resposta curta';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    if (items.some((i) => i.en.trim().toLowerCase() === front.trim().toLowerCase())) {
      setFlash('Esse cartão já existe.');
      return;
    }
    const card: { en: string; pt: string; ex?: string } = { en: front.trim(), pt: back.trim() };
    if (ex.trim()) card.ex = ex.trim();
    onAdd(card);
    setFlash(`✅ "${front.trim()}" entrou na revisão.`);
    setFront('');
    setBack('');
    setEx('');
  };

  return (
    <section className="screen" aria-label={title}>
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">{title}</h1>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        {language
          ? `Crie cartões com frases que você quer aprender em ${language}. Eles entram nas viagens com os mesmos formatos e a mesma revisão espaçada.`
          : 'Transforme o que você precisa lembrar (manuais, procedimentos, conceitos) em cartões curtos: de um lado o termo ou a pergunta, do outro a resposta. Eles entram nas viagens com os mesmos formatos e a mesma revisão espaçada.'}
      </p>

      <ToolRow tools={tools} label="Outras formas de criar cartões" />

      <form className="settings-card glass" onSubmit={submit}>
        <label className="eyebrow" htmlFor="card-front">
          {frontLabel}
        </label>
        <input id="card-front" className="type-input" value={front} onChange={(e) => setFront(e.target.value)} placeholder={language ? 'A frase que você quer aprender' : 'Ex.: Prazo para responder um chamado'} autoComplete="off" />
        <label className="eyebrow" htmlFor="card-back">
          {backLabel}
        </label>
        <input id="card-back" className="type-input" value={back} onChange={(e) => setBack(e.target.value)} placeholder={language ? 'O que ela quer dizer' : 'Ex.: 24 horas úteis'} autoComplete="off" maxLength={90} />
        <label className="eyebrow" htmlFor="card-ex">
          {language ? 'Frase de exemplo (opcional)' : 'Frase de contexto (opcional)'}
        </label>
        <input id="card-ex" className="type-input" value={ex} onChange={(e) => setEx(e.target.value)} placeholder="Uma frase que use o termo" autoComplete="off" />
        <button type="submit" className="btn btn-primary btn-block" disabled={!front.trim() || !back.trim()}>
          Criar cartão
        </button>
        {flash && (
          <p className="muted small" role="status" style={{ margin: 0 }}>
            {flash}
          </p>
        )}
      </form>

      <p className="eyebrow">
        {items.length} {items.length === 1 ? 'cartão' : 'cartões'}
      </p>
      <ul className="situation-list">
        {[...items].reverse().map((item, i) => (
          <motion.li key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
            <div className="situation glass">
              <span className="texts">
                <strong>{item.en}</strong>
                <span>{item.pt}</span>
                {item.origin && <span>{item.origin}</span>}
              </span>
              <button type="button" className="icon-btn" onClick={() => onRemove(item.id)} aria-label={`Apagar o cartão ${item.en}`}>
                <IconX />
              </button>
            </div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
