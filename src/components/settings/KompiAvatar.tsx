import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface KompiAvatarProps {
  size: number;
  // Image to show instead of the default Kompi.
  src?: string;
}

// Kompi is a placeholder image for now: the final character comes later.
export function KompiAvatar({ size, src = '/kompi-search.webp' }: KompiAvatarProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.img
      src={src}
      alt={t('settings.kompi.alt')}
      draggable={false}
      animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain drop-shadow-[0_6px_6px_color-mix(in_srgb,var(--shadow-ink)_15%,transparent)]"
    />
  );
}
