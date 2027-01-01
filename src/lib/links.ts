import { voiceHash } from './voiceKeys';

/**
 * Endereços internos: cada conteúdo tem um identificador que não muda com título, tela ou versão.
 * - Anotação: `#nota=<id>` (o id já é único entre os módulos).
 * - Os outros: `#<tipo>=<módulo>/<id>`, codificado.
 * O endereço nunca leva texto seu: cartão próprio tem a frase no id, então vai só uma assinatura (`~…`).
 * Tipos e ids publicados não mudam de nome: links guardados dependem deles.
 */
export const CONTENT_KINDS = ['nota', 'cartao', 'musica', 'escrita', 'conceito', 'historia', 'conversa', 'roteiro', 'caso'] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export interface ContentRef {
  kind: ContentKind;
  module: string;
  id: string;
}

/** O que um endereço diz: a anotação não traz o módulo, e o id pode ser a assinatura de um cartão. */
export type LinkTarget = Omit<ContentRef, 'module'> & { module?: string };

const MAX = 400;
const signature = (id: string) => `~${voiceHash(id)}`;
const isKind = (v: string): v is ContentKind => (CONTENT_KINDS as readonly string[]).includes(v);

/** O texto do usuário faz parte do id? (`mine:<frase>`; os criados de anotações usam o id delas.) */
const hasText = (ref: ContentRef) => ref.kind === 'cartao' && ref.id.startsWith('mine:') && !ref.id.startsWith('mine:note:');

export const sameRef = (a: ContentRef, b: ContentRef) => a.kind === b.kind && a.module === b.module && a.id === b.id;

export function linkOf(ref: ContentRef): string {
  const id = hasText(ref) ? signature(ref.id) : ref.id;
  return `#${ref.kind}=${encodeURIComponent(ref.kind === 'nota' ? id : `${ref.module}/${id}`)}`;
}

/** Lê `#tipo=…`. Devolve null para qualquer outra coisa (inclusive `#anotar=`). */
export function parseLink(hash: string): LinkTarget | null {
  const match = /^#([a-z]+)=(.+)$/.exec(hash.trim());
  if (!match || !isKind(match[1] as string) || hash.length > MAX) return null;
  const kind = match[1] as ContentKind;
  let value: string;
  try {
    value = decodeURIComponent(match[2] as string);
  } catch {
    return null;
  }
  if (kind === 'nota') return { kind, id: value };
  const cut = value.indexOf('/');
  return cut > 0 && cut < value.length - 1 ? { kind, module: value.slice(0, cut), id: value.slice(cut + 1) } : null;
}

/** Endereços internos citados num texto (colados numa anotação, por exemplo). */
export function linksIn(text: string): LinkTarget[] {
  return [...text.matchAll(/#[a-z]+=[A-Za-z0-9%._~!'()*-]+/g)].flatMap(([raw]) => {
    // Pontuação do fim da frase não faz parte do endereço.
    const link = parseLink(raw.replace(/[.!')]+$/, ''));
    return link ? [link] : [];
  });
}

export function pointsTo(link: LinkTarget, ref: ContentRef): boolean {
  return link.kind === ref.kind && (link.module === undefined || link.module === ref.module)
    && (link.id === ref.id || (hasText(ref) && link.id === signature(ref.id)));
}
