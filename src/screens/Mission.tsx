import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { Item, Pack } from '../data/types';
import {
  MISSION_MIN_EXPRESSIONS, MISSION_RATIO, foundExpressions, missionGaps, missionReady, seenShare,
  type MissionKind, type MissionRecord, type Missions,
} from '../lib/mission';
import type { CardState } from '../lib/srs';

interface Props {
  packs: readonly Pack[];
  cards: Readonly<Record<string, CardState>>;
  missions: Missions | undefined;
  kind: MissionKind;
  speechLang: string | null;
  /** Nome do idioma ("inglês"), ou null nos módulos de conceitos. */
  target: string | null;
  planetName: (pack: Pack) => string;
  /** Planeta aberto direto (vindo da Galáxia). */
  initialPack?: string;
  /** Abre a Chamada da Endurance (só quando o servidor da IA está configurado). */
  onCall?: () => void;
  onSave: (packId: string, record: MissionRecord) => void;
  onBack: () => void;
}

const dateText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

const INTRO: Record<MissionKind, string> = {
  language: `Conte uma situação deste planeta usando pelo menos ${MISSION_MIN_EXPRESSIONS} expressões dele. Pode escrever ou falar pelo microfone do teclado.`,
  concept: 'Aplique um conceito deste planeta a uma situação real sua: o que aconteceu, o que você decide e o que espera que aconteça.',
  music: 'Toque ou identifique algo deste planeta (no instrumento ou numa música) e registre como foi.',
  work: 'Descreva de memória um procedimento deste planeta, passo a passo. Depois compare com os seus cartões.',
};

/** Missão final do planeta (beta): produção e uso real, opcional e sem nota. */
export function Mission({ packs, cards, missions, kind, speechLang, target, planetName, initialPack, onCall, onSave, onBack }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [packId, setPackId] = useState<string | null>(initialPack ?? null);
  const [text, setText] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [itemId, setItemId] = useState('');
  const [done, setDone] = useState(false);
  const pack = packs.find((p) => p.id === packId && missionReady(p, cards));

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [packId, done]);

  const seen = useMemo(() => (pack ? pack.items.filter((item) => cards[item.id]) : []), [pack, cards]);
  const found = useMemo(() => (pack && (kind === 'language' || kind === 'work') ? foundExpressions(text, pack.items, speechLang) : []), [pack, kind, text, speechLang]);
  const gaps = missionGaps(kind, text, fields, found.length);
  const suggestions = seen.slice(0, 16);
  const extra = found.filter((item) => !suggestions.includes(item));

  const open = (id: string) => {
    setPackId(id);
    setText('');
    setFields({});
    setItemId('');
    setDone(false);
  };

  const finish = () => {
    if (!pack || gaps.length) return;
    const record: MissionRecord = { at: Date.now(), kind, text: text.trim() };
    const chosen = kind === 'concept' || kind === 'music' ? itemId || seen[0]?.id : undefined;
    if (chosen) record.itemId = chosen;
    if (Object.keys(fields).length) record.fields = fields;
    if (found.length) record.used = found.map((item) => item.id);
    onSave(pack.id, record);
    setDone(true);
  };

  const field = (key: string, label: string, rows = 3) => (
    <label className="muted small" style={{ display: 'grid', gap: 6 }}>
      {label}
      <textarea className="type-input import-box" rows={rows} value={fields[key] ?? ''} onChange={(event) => setFields((f) => ({ ...f, [key]: event.target.value }))} />
    </label>
  );

  const chips = (list: readonly Item[], on: ReadonlySet<string>) => (
    <div className="bank" style={{ justifyContent: 'flex-start' }}>
      {list.map((item) => (
        <span key={item.id} className={`chip${on.has(item.id) ? ' on' : ''}`} title={item.pt}>{on.has(item.id) ? '✓ ' : ''}{item.en}</span>
      ))}
    </div>
  );

  return (
    <section className="screen" aria-label="Missão final do planeta">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={pack && !initialPack ? () => setPackId(null) : onBack}><IconArrowLeft /></button>
        <h1 className="page-title" tabIndex={-1} ref={heading}>{pack ? `Missão em ${planetName(pack)}` : 'Missão final'}</h1>
        <span className="beta-tag">beta</span>
      </div>

      {!pack && (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Quando você já viu {Math.round(MISSION_RATIO * 100)}% de um planeta, ele libera uma missão para usar o que aprendeu de verdade.
            É opcional, não trava o próximo planeta e pode ser refeita.
          </p>
          <ul className="situation-list">
            {packs.map((p) => {
              const ready = missionReady(p, cards);
              const last = missions?.[p.id]?.at(-1);
              return (
                <li key={p.id}>
                  <button type="button" className="situation glass" disabled={!ready} onClick={() => open(p.id)}>
                    <span className="texts">
                      <strong>{last ? '🏆 ' : ready ? '🏁 ' : ''}{planetName(p)} · {p.title}</strong>
                      <span>
                        {last ? `Concluída em ${dateText(last.at)} · tocar para refazer`
                          : ready ? 'Missão disponível'
                            : `${Math.round(seenShare(p, cards) * 100)}% visto · a missão aparece com ${Math.round(MISSION_RATIO * 100)}%`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {pack && done && (
        <motion.div className="settings-card glass" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>🏆 Missão concluída em {planetName(pack)}!</p>
          <p className="muted small" style={{ margin: 0 }}>O planeta ganhou a bandeira na Galáxia. Você pode refazer quando quiser.</p>
          {found.length > 0 && <p className="muted small" style={{ margin: 0 }}>Você usou {found.length} {found.length === 1 ? 'item' : 'itens'} do planeta.</p>}
          <button type="button" className="btn btn-primary btn-block" onClick={initialPack ? onBack : () => setPackId(null)}>Voltar</button>
        </motion.div>
      )}

      {pack && !done && (
        <>
          <p className="muted" style={{ margin: 0 }}>{INTRO[kind]}</p>

          {kind === 'language' && (
            <>
              <p className="muted small" style={{ margin: 0 }}>Ideias de expressões deste planeta:</p>
              {chips(suggestions, new Set(found.map((i) => i.id)))}
              <textarea
                className="type-input import-box journal-box"
                rows={7}
                lang={speechLang ?? undefined}
                value={text}
                onChange={(event) => setText(event.target.value)}
                aria-label={`Seu relato${target ? ` em ${target}` : ''}`}
                placeholder={target ? `Escreva em ${target}…` : 'Escreva aqui…'}
              />
              <p className="small" aria-live="polite" style={{ margin: 0 }}>
                {found.length >= MISSION_MIN_EXPRESSIONS
                  ? `✓ ${found.length} expressões reconhecidas.`
                  : `${found.length} de ${MISSION_MIN_EXPRESSIONS} expressões reconhecidas.`}
              </p>
              {extra.length > 0 && <>
                <p className="muted small" style={{ margin: 0 }}>Outras do planeta que você usou:</p>
                {chips(extra, new Set(extra.map((i) => i.id)))}
              </>}
              {onCall && (
                <button type="button" className="btn btn-ghost btn-block" onClick={onCall}>📞 Prefiro falar na Chamada da Endurance</button>
              )}
            </>
          )}

          {(kind === 'concept' || kind === 'music') && (
            <label className="muted small" style={{ display: 'grid', gap: 6 }}>
              {kind === 'concept' ? 'Conceito' : 'O que do planeta'}
              <select className="type-input" value={itemId || seen[0]?.id || ''} onChange={(event) => setItemId(event.target.value)}>
                {seen.map((item) => <option key={item.id} value={item.id}>{item.en}</option>)}
              </select>
            </label>
          )}

          {kind === 'concept' && (
            <>
              <label className="muted small" style={{ display: 'grid', gap: 6 }}>
                Situação real
                <textarea className="type-input import-box" rows={3} value={text} onChange={(event) => setText(event.target.value)} />
              </label>
              {field('decisao', 'Decisão (o que você faz aplicando o conceito)')}
              {field('resultado', 'Resultado esperado')}
            </>
          )}

          {kind === 'music' && (
            <>
              <div className="row" role="radiogroup" aria-label="O que você fez" style={{ gap: 8 }}>
                {[['tocar', 'Toquei'], ['identificar', 'Identifiquei']].map(([value, label]) => (
                  <button key={value} type="button" role="radio" aria-checked={fields.modo === value}
                    className={`chip${fields.modo === value ? ' on' : ''}`} onClick={() => setFields((f) => ({ ...f, modo: value! }))}>
                    {label}
                  </button>
                ))}
              </div>
              <label className="muted small" style={{ display: 'grid', gap: 6 }}>
                Como foi?
                <textarea className="type-input import-box" rows={4} value={text} onChange={(event) => setText(event.target.value)} />
              </label>
            </>
          )}

          {kind === 'work' && (
            <>
              <textarea className="type-input import-box journal-box" rows={8} value={text} onChange={(event) => setText(event.target.value)}
                aria-label="Seu procedimento, de memória" placeholder="1. Primeiro…" />
              {text.trim() && (
                <div className="settings-card glass">
                  <p style={{ margin: 0, fontWeight: 700 }}>Comparando com os cartões: {found.length} de {pack.items.length} aparecem no seu texto</p>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {pack.items.map((item) => (
                      <li key={item.id} className={found.includes(item) ? '' : 'muted'}>{found.includes(item) ? '✓ ' : ''}<strong>{item.en}</strong> · {item.pt}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <button type="button" className="btn btn-primary btn-block" disabled={gaps.length > 0} onClick={finish}>Concluir missão</button>
        </>
      )}
    </section>
  );
}
