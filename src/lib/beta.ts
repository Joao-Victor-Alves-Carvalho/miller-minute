/**
 * Recursos em teste (beta). Para tirar do app de vez, troque MEMORY_BETA_AVAILABLE para false:
 * a Estação da Memória, os ganchos e as salas de gênero somem de todas as telas, e os dados que o
 * João criou continuam guardados no progresso (voltam se ligar de novo).
 */
export const MEMORY_BETA_AVAILABLE = true;

const KEY = 'alexandria:beta-memoria';

/** Técnicas de memória ligadas? (interruptor do código + escolha do João em Ajustes). */
export function memoryEnabled(): boolean {
  if (!MEMORY_BETA_AVAILABLE) return false;
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setMemoryEnabled(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // ignora
  }
}
