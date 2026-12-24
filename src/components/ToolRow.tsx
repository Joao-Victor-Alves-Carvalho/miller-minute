export interface Tool {
  emoji: string;
  title: string;
  /** Itens esperando (0 = sem aviso). */
  count?: number;
  onClick: () => void;
}

/** Atalhos para as ferramentas que fazem parte de uma tela. */
export function ToolRow({ tools, label }: { tools: readonly Tool[]; label: string }) {
  if (tools.length === 0) return null;
  return (
    <div className="suggest-row" role="group" aria-label={label}>
      {tools.map((t) => (
        <button key={t.title} type="button" className="suggest" onClick={t.onClick}>
          <span aria-hidden="true">{t.emoji}</span> {t.title}{t.count ? ` (${t.count})` : ''}
        </button>
      ))}
    </div>
  );
}
