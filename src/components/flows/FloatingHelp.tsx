import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { KompiAvatar } from '../settings/KompiAvatar';
import { HelpChatPanel } from './HelpChatPanel';

// Kompi floats at the bottom right of the profile page and opens the same
// helper chat as on the map. The results lead to the map.
interface FloatingHelpProps {
  // Hide Kompi while the trainer chat is open (the chat itself stays in memory).
  isHidden?: boolean;
}

export function FloatingHelp({ isHidden = false }: FloatingHelpProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  // The chat stays mounted after the first opening, so the conversation is kept.
  const [hasOpened, setHasOpened] = useState(false);

  const open = () => {
    setHasOpened(true);
    setIsOpen(true);
  };

  return (
    <div className={isHidden ? 'hidden' : 'hidden md:block'}>
      {hasOpened && (
        <div
          className={
            isOpen
              ? 'fixed bottom-5 right-5 z-50 flex h-[min(36rem,calc(100dvh-2.5rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col'
              : 'hidden'
          }
        >
          <HelpChatPanel
            onClose={() => setIsOpen(false)}
            onOpenFlow={(flowKey) =>
              navigate(`/map?flow=${encodeURIComponent(flowKey)}`)
            }
            onOpenService={(serviceId) =>
              navigate(`/map?service=${encodeURIComponent(serviceId)}`)
            }
          />
        </div>
      )}

      {!isOpen && (
        <button
          type="button"
          onClick={open}
          aria-label={`${t('help.hint.title')} ${t('help.hint.action')}`}
          className="group fixed bottom-6 right-10 z-40 flex cursor-pointer items-end gap-2 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
        >
          {/* The message shows when the mouse or the keyboard focus is on Kompi. */}
          <span className="mb-8 rounded-2xl rounded-br-sm border border-teal-ink/15 bg-surface px-3.5 py-2 text-left leading-snug opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
            <span className="block text-sm font-semibold text-emerald-ink">
              {t('help.hint.title')}
            </span>
            <span className="block max-w-[14rem] text-xs text-foreground/70">
              {t('help.hint.action')}
            </span>
          </span>
          <KompiAvatar size={104} src="/kompi-ai-left.webp" />
        </button>
      )}
    </div>
  );
}
