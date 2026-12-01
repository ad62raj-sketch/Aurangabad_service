import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buildWhatsAppUrl } from '../utils/whatsapp.ts';

interface WhatsAppHelpWidgetProps {
  whatsappNumber: string;
}

export function WhatsAppHelpWidget({ whatsappNumber }: WhatsAppHelpWidgetProps) {
  const [showBubble, setShowBubble] = useState(true);

  useEffect(() => {
    let hideTimer: number | undefined;

    const triggerBubble = () => {
      setShowBubble(true);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
      hideTimer = window.setTimeout(() => {
        setShowBubble(false);
      }, 3000);
    };

    // Show immediately for 3 seconds on initial render
    triggerBubble();

    // Repeat every 30 seconds and auto-close after 3 seconds
    const repeatInterval = window.setInterval(triggerBubble, 30000);

    return () => {
      window.clearInterval(repeatInterval);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
    };
  }, []);

  const helpUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Hello Aurangabad Service! May I get help with booking a home service?',
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: -16, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-40"
    >
      <a
        href={helpUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="May I help you? Chat with us on WhatsApp"
        className="group flex items-center gap-2 sm:gap-2.5 focus:outline-none"
      >
        {/* Circular Avatar with Person Illustration */}
        <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#0F766E] to-[#10B981] border-2 border-white shadow-xl group-hover:scale-105 transition-transform flex items-center justify-center shrink-0">
          {/* Online Green Pulse Dot */}
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#25D366] border-2 border-white"
          />

          {/* Friendly Helper Person SVG inside Circle */}
          <svg
            viewBox="0 0 64 64"
            className="w-9 h-9 sm:w-11 sm:h-11"
            fill="none"
            aria-hidden="true"
          >
            {/* Shoulders / Uniform Shirt */}
            <path
              d="M14 58 C14 45 22 40 32 40 C42 40 50 45 50 58"
              fill="#FFFFFF"
              fillOpacity="0.95"
            />
            {/* Collar Detail */}
            <path
              d="M27 40 L32 46 L37 40"
              stroke="#0F766E"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Neck */}
            <rect x="28" y="34" width="8" height="8" rx="3" fill="#FCD5B5" />
            {/* Head / Face */}
            <circle cx="32" cy="24" r="11" fill="#FCD5B5" />
            {/* Hair */}
            <path
              d="M21 23 C21 15 26 11 32 11 C38 11 43 15 43 23 C41 19 37 17 32 17 C27 17 23 19 21 23 Z"
              fill="#18181B"
            />
            {/* Headset Band & Earcup */}
            <path
              d="M19.5 24 C19.5 16.5 25 11.5 32 11.5 C39 11.5 44.5 16.5 44.5 24"
              stroke="#18181B"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect x="18" y="21" width="4" height="7" rx="2" fill="#18181B" />
            <rect x="42" y="21" width="4" height="7" rx="2" fill="#18181B" />
            {/* Headset Mic */}
            <path
              d="M44 27 C44 31 39 32 35 31.5"
              stroke="#18181B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Eyes & Friendly Smile */}
            <circle cx="28" cy="23.5" r="1.4" fill="#18181B" />
            <circle cx="36" cy="23.5" r="1.4" fill="#18181B" />
            <path
              d="M28.5 28 C30 30 34 30 35.5 28"
              stroke="#9A3412"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Floating "May I help you?" Pop-up Speech Bubble (shows 3s, repeats every 30s) */}
        <AnimatePresence>
          {showBubble && (
            <motion.div
              initial={{ opacity: 0, x: -8, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -8, scale: 0.92 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative bg-white border border-zinc-200 group-hover:border-[#25D366] rounded-2xl shadow-lg group-hover:shadow-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 transition-colors"
            >
              <p className="font-display text-xs sm:text-sm font-bold text-zinc-900 leading-tight whitespace-nowrap">
                May I help you?
              </p>
              <p className="text-[10px] sm:text-[11px] font-semibold text-[#128C7E] flex items-center gap-1 mt-0.5 whitespace-nowrap">
                <MessageCircle className="w-3 h-3 fill-[#25D366] text-[#25D366]" />
                <span>Chat on WhatsApp</span>
              </p>
              {/* Left-pointing speech bubble pointer */}
              <span
                aria-hidden="true"
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-l border-b border-zinc-200 group-hover:border-[#25D366] rotate-45"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </a>
    </motion.div>
  );
}
