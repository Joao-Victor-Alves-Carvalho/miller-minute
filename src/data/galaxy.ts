import type { Pack } from './types';

/**
 * A galáxia do jogo: cada pacote de palavras é um planeta para explorar.
 * Nomes e visuais originais do Miller Minute.
 */
export interface Planet {
  id: string;
  name: string;
  emoji: string;
  /** Frase curta sobre o lugar (aparece no mapa e no pouso). */
  tagline: string;
  /** Duas cores do planeta (gradiente). */
  colors: [string, string];
}

const PLANETS: Record<string, Planet> = {
  p1: { id: 'p1', name: 'Lumen', emoji: '🌕', tagline: 'Onde nascem as primeiras palavras', colors: ['#8b5cf6', '#22d3ee'] },
  p2: { id: 'p2', name: 'Verdana', emoji: '🌿', tagline: 'Feiras, ruas e cozinhas do dia a dia', colors: ['#34d399', '#0ea5e9'] },
  viagem: { id: 'viagem', name: 'Odisseia', emoji: '🧳', tagline: 'Portos espaciais, hotéis e passeios', colors: ['#fb923c', '#ec4899'] },
  trabalho: { id: 'trabalho', name: 'Forja', emoji: '⚒️', tagline: 'Estações de trabalho e reuniões', colors: ['#f59e0b', '#ef4444'] },
  cinema: { id: 'cinema', name: 'Cinerama', emoji: '🎬', tagline: 'Holofotes, roteiros e cenas', colors: ['#f472b6', '#7c3aed'] },
  fr2: { id: 'fr2', name: 'Belleville', emoji: '🚇', tagline: 'Pedir ajuda e combinar encontros em francês', colors: ['#0369a1', '#38bdf8'] },
  it2: { id: 'it2', name: 'Porta Nuova', emoji: '🚉', tagline: 'Pedir ajuda e combinar encontros em italiano', colors: ['#15803d', '#4ade80'] },
  lvfbi: { id: 'lvfbi', name: 'Encontro', emoji: '💬', tagline: 'Escuta, vínculo e sinais sociais em contexto', colors: ['#7c3aed', '#a78bfa'] },
  fr1: { id: 'fr1', name: 'Lutécia', emoji: '🥐', tagline: 'Cafés, estações e as primeiras frases em francês', colors: ['#3b82f6', '#f43f5e'] },
  it1: { id: 'it1', name: 'Vesúvia', emoji: '🍝', tagline: 'Praças, cafés e as primeiras frases em italiano', colors: ['#22c55e', '#ef4444'] },
  mu1: { id: 'mu1', name: 'Harmonia', emoji: '🎼', tagline: 'Onde as notas viram música', colors: ['#f59e0b', '#a855f7'] },
  lv48: { id: 'lv48', name: 'Corte', emoji: '♟️', tagline: 'Intrigas, estratégia e as leis do poder', colors: ['#b45309', '#1e3a8a'] },
  est1: { id: 'est1', name: 'Meridiano', emoji: '🧭', tagline: 'Posto de navegação da Alexandria, onde cada nova pista pode mudar a rota', colors: ['#164e63', '#0891b2'] },
  com1: { id: 'com1', name: 'Pórtico', emoji: '💬', tagline: 'Porto orbital onde tripulações se escutam e negociam acordos', colors: ['#6d28d9', '#a855f7'] },
  psi1: { id: 'psi1', name: 'Paralaxe', emoji: '🔎', tagline: 'Observatório que cruza relatos e registros de toda a rede', colors: ['#92400e', '#d97706'] },
  conversa: { id: 'conversa', name: 'Entreposto', emoji: '🎙️', tagline: 'Na praça de encontro das tripulações, sempre há um jeito de continuar a conversa', colors: ['#0ea5e9', '#a855f7'] },
  fr3: { id: 'fr3', name: 'Saint-Malo', emoji: '⛴️', tagline: 'Reservas, bagagens e encontros num porto de passagem', colors: ['#0369a1', '#fb7185'] },
  it3: { id: 'it3', name: 'Trastevere', emoji: '🧳', tagline: 'Faça uma reserva, peça uma recomendação e puxe conversa na praça', colors: ['#b45309', '#65a30d'] },
  mu2: { id: 'mu2', name: 'Cadência', emoji: '🎹', tagline: 'Uma estação de ensaio para ler cifras e reconhecer o papel dos acordes', colors: ['#7c3aed', '#f59e0b'] },
  fr4: { id: 'fr4', name: 'Lyon', emoji: '🍲', tagline: 'Mesa posta, relógios e pedidos', colors: ['#f97316', '#fbbf24'] },
  fr5: { id: 'fr5', name: 'Bordeaux', emoji: '🚋', tagline: 'Cruze a cidade e encontre o que precisa', colors: ['#0e7490', '#67e8f9'] },
  fr6: { id: 'fr6', name: 'Annecy', emoji: '⛰️', tagline: 'Ações e sentimentos da vida diária', colors: ['#1d4ed8', '#c4b5fd'] },
  it4: { id: 'it4', name: 'Bologna', emoji: '🍝', tagline: 'Sabores, números e horários', colors: ['#b91c1c', '#fb923c'] },
  it5: { id: 'it5', name: 'Torino', emoji: '🚋', tagline: 'Da estação ao hotel por ruas novas', colors: ['#2563eb', '#a5b4fc'] },
  it6: { id: 'it6', name: 'Perugia', emoji: '🌿', tagline: 'Verbos e estados para contar seu dia', colors: ['#15803d', '#bef264'] },
  papo: { id: 'papo', name: 'Varanda', emoji: '🪑', tagline: 'Um deque aberto onde desconhecidos viram companhia', colors: ['#f97316', '#facc15'] },
  contar: { id: 'contar', name: 'Fogueira', emoji: '🔥', tagline: 'Todo viajante que chega traz uma história', colors: ['#dc2626', '#f59e0b'] },
  planos: { id: 'planos', name: 'Calendária', emoji: '🗓️', tagline: 'Luas que marcam encontros, convites e desencontros', colors: ['#0d9488', '#a3e635'] },
  resolver: { id: 'resolver', name: 'Oficina', emoji: '🧰', tagline: 'Aqui todo imprevisto tem conserto, se você souber pedir', colors: ['#475569', '#38bdf8'] },
  phrasal: { id: 'phrasal', name: 'Engrenagem', emoji: '⚙️', tagline: 'Verbos pequenos que movem conversas inteiras', colors: ['#9333ea', '#f43f5e'] },
  reacoes: { id: 'reacoes', name: 'Maré', emoji: '🌊', tagline: 'Um oceano que muda de humor a cada resposta', colors: ['#2563eb', '#f472b6'] },
  mine: { id: 'mine', name: 'Eco', emoji: '🪞', tagline: 'Feito das suas próprias frases', colors: ['#ffc94d', '#22d3ee'] },
};

/** Planeta de um pacote (pacotes futuros ganham um planeta genérico com o nome do pacote). */
export function planetFor(pack: Pick<Pack, 'id' | 'title'>): Planet {
  return PLANETS[pack.id] ?? { id: pack.id, name: pack.title, emoji: '🪐', tagline: 'Um mundo novo para explorar', colors: ['#64748b', '#22d3ee'] };
}

/** Pacote de um item pelo id ("p1:hello" → "p1"). */
export function packOfItem(itemId: string): string {
  return itemId.split(':')[0] ?? '';
}
