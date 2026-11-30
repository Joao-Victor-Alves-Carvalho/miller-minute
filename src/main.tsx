import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { Root } from './Root';
import { STORAGE_KEY } from './lib/progress';
import { installAudioUnlock } from './lib/sfx';
import { installVoiceUnlock, loadVoiceIndex } from './lib/speech';
import { applyAppearance, getAppearance } from './lib/theme';
import './styles.css';

// Aplica claro/escuro antes da primeira tela (sem piscar).
applyAppearance(getAppearance(STORAGE_KEY));

registerSW({ immediate: true });

// Mantém os efeitos sonoros funcionando depois de pausas do sistema (voz, microfone, segundo plano).
installAudioUnlock();

// Vozes gravadas (ElevenLabs): lista dos áudios guardados no aparelho e liberação no iPhone.
void loadVoiceIndex();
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
