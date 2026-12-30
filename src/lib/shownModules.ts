import { modules, type LearningModule } from '../data/modules';

/**
 * Quais módulos aparecem na central. O João escolhe em "Escolher módulos"; sem escolha, vale o padrão
 * do registro (`hidden`). Esconder nunca apaga nada: salvamentos e sincronização levam todos os módulos.
 */
const KEY = 'alexandria:modulos-visiveis';

function choices(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function shownModules(): LearningModule[] {
  const chosen = choices();
  const shown = modules.filter((m) => (typeof chosen[m.id] === 'boolean' ? chosen[m.id] : !m.hidden));
  // A central nunca fica vazia.
  return shown.length > 0 ? shown : modules.filter((m) => !m.hidden);
}

/** Mostra ou esconde um módulo. Devolve false se era o último visível (não esconde). */
export function setModuleShown(id: string, on: boolean): boolean {
  const shown = shownModules();
  if (!on && shown.length === 1 && shown[0]?.id === id) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...choices(), [id]: on }));
    return true;
  } catch {
    return false;
  }
}
