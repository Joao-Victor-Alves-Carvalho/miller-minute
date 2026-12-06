import { motion } from 'motion/react';
import { canSpeak, canSpeakOnDevice, speak, speakOnDevice } from '../lib/speech';
import { IconSpeaker } from './Icons';

export function SpeakButton({ text, size = 'big', language, deviceVoice }: {
  text: string;
  size?: 'big' | 'small';
  language?: string;
  deviceVoice?: boolean;
}) {
  if (deviceVoice ? !canSpeakOnDevice(language) : !canSpeak(language)) return null;
  return (
    <motion.button
      type="button"
      className={size === 'big' ? 'icon-btn speak-btn' : 'icon-btn'}
      whileTap={{ scale: 0.88 }}
      onClick={() => deviceVoice ? speakOnDevice(text, 0.9, language) : speak(text, 0.9, language)}
      aria-label={`Ouvir: ${text}`}
    >
      <IconSpeaker />
    </motion.button>
  );
}
