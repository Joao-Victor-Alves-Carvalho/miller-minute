import { frances4, frances5, frances6 } from './modules/francesExtra';
import { italiano4, italiano5, italiano6 } from './modules/italianoExtra';
import { pack1 } from './pack1';
import { pack2 } from './pack2';
import { themes } from './themes';
import { conversa } from './conversa';
import { conversaExtra } from './conversaExtra';
import { frances1, frances2, frances3 } from './modules/frances';
import { italiano1, italiano2, italiano3 } from './modules/italiano';
import { leisDoPoder, manualPersuasaoFbi } from './modules/livros';
import { musica1, musica2 } from './modules/musica';
import { comunicacao1, estrategia1, psicologia1 } from './modules/casos';
import type { Item, Pack } from './types';

/** Pacotes em ordem de desbloqueio. Novos pacotes entram no fim desta lista. */
export const packs: Pack[] = [pack1, pack2, ...themes, conversa, ...conversaExtra];

/** Pacotes das outras disciplinas da central (ids com prefixo próprio, sem colisão). */
const otherPacks: Pack[] = [frances1, italiano1, musica1, leisDoPoder, estrategia1, comunicacao1, psicologia1, frances2, italiano2, manualPersuasaoFbi, frances3, italiano3, musica2, frances4, frances5, frances6, italiano4, italiano5, italiano6];

export const itemsById: ReadonlyMap<string, Item> = new Map(
  [...packs, ...otherPacks].flatMap((pack) => pack.items.map((item) => [item.id, item] as const)),
);

/** Itens do pacote "Minhas frases" (vêm do progresso; registrados pelo App). */
let customItems = new Map<string, Item>();

export function setCustomItems(items: readonly Item[]): void {
  customItems = new Map(items.map((item) => [item.id, item]));
}

/** Procura um item nos pacotes fixos e nas suas frases. */
export function getItem(id: string): Item | undefined {
  return itemsById.get(id) ?? customItems.get(id);
}

export const MINE_PACK_ID = 'mine';

export function minePack(items: Item[], title = 'Minhas frases'): Pack {
  return { id: MINE_PACK_ID, title, subtitle: 'Criados por você (e, no inglês, pelas conversas, diário e frases capturadas)', kind: 'mine', items };
}
