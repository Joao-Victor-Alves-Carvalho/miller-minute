import { motion } from 'motion/react';
import { canSpeak, speak } from '../lib/speech';
import { IconSpeaker } from './Icons';

export function SpeakButton({ text, size = 'big', language }: {
  text: string;
  size?: 'big' | 'small';
  language?: string;
}) {
  if (!canSpeak(language)) return null;
  return (
    <motion.button
      type="button"
      className={size === 'big' ? 'icon-btn speak-btn' : 'icon-btn'}
      whileTap={{ scale: 0.88 }}
      onClick={() => speak(text, 0.9, language)}
      aria-label={`Ouvir: ${text}`}
    >
      <IconSpeaker />
    </motion.button>
  );
}
