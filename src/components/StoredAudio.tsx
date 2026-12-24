import { useEffect, useState } from 'react';

/** Player que carrega o áudio guardado no aparelho só quando aparece. */
export function StoredAudio({ id, label, load }: { id: string; label: string; load: (id: string) => Promise<Blob | undefined> }) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    void load(id)
      .then((blob) => {
        if (!alive) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, load]);
  if (missing) return <p className="muted small">Áudio não encontrado neste aparelho.</p>;
  return url ? <audio controls src={url} aria-label={label} preload="metadata" className="capsule-audio" /> : <p className="muted small">Carregando…</p>;
}
