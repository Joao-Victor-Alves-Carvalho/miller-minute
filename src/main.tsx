import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { Root } from './Root';
import { STORAGE_KEY } from './lib/progress';
import { installAudioUnlock } from './lib/sfx';
import { installVoiceUnlock } from './lib/speech';
import { installVoiceSync } from './lib/voiceStore';
import { installAutoSaves } from './lib/saves';
import { installSync } from './lib/sync';
import { applyAppearance, getAppearance } from './lib/theme';
import './styles.css';

// Aplica claro/escuro antes da primeira tela (sem piscar).
applyAppearance(getAppearance(STORAGE_KEY));

// Salvamento automático do progresso (antes de qualquer tela mexer nele).
installAutoSaves(__APP_VERSION__);

// Sincronização entre aparelhos (se o servidor estiver configurado).
installSync();

registerSW({ immediate: true });

// Mantém os efeitos sonoros funcionando depois de pausas do sistema (voz, microfone, segundo plano).
installAudioUnlock();

// Vozes gravadas (ElevenLabs): guardadas no aparelho; no iPhone, o player é liberado no 1º toque.
// Baixa as vozes que faltam (com progresso na central) e retoma quando a internet volta.
installVoiceSync();
installVoiceUnlock();

// Pede ao navegador para não apagar o progresso salvo quando faltar espaço.
navigator.storage?.persist?.().catch(() => undefined);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <MotionConfig reducedMotion="user">
        <Root />
      </MotionConfig>
    </StrictMode>,
  );
}
