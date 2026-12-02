import { ExternalLink, Instagram, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface InstagramFollowModalProps {
  open: boolean;
  onClose: () => void;
}

const INSTAGRAM_URL =
  'https://www.instagram.com/aurangabad_service_26?dmpr=MXV0MTYyM2JjemRldg==';
const INSTAGRAM_HANDLE = 'aurngabad_service26';

export function InstagramFollowModal({ open, onClose }: InstagramFollowModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="region"
          aria-label="Instagram update notification"
          className="fixed top-3 inset-x-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-[70] pointer-events-none"
        >
          <motion.div
            initial={{ opacity: 0, y: -96, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -96, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="pointer-events-auto bg-white/95 backdrop-blur-md border border-zinc-200 rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Thin Instagram accent top bar */}
            <div className="h-1 w-full bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737]" />

            <div className="px-3.5 py-3 flex items-center gap-3">
              {/* Instagram Icon Badge */}
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#833AB4] via-[#FD1D1D] to-[#F77737] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Instagram className="w-5 h-5" />
              </div>

              {/* Notification Copy */}
              <div className="flex-1 min-w-0">
                <p className="font-display text-xs sm:text-sm font-bold text-zinc-900 truncate">
                  Follow @{INSTAGRAM_HANDLE}
                </p>
                <p className="text-[11px] sm:text-xs text-zinc-600 leading-snug line-clamp-2 mt-0.5">
                  Update offers &amp; Aurangabad Service family se judne ke liye Instagram follow karein!
                </p>
              </div>

              {/* Action Buttons: Follow + Cross X */}
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] hover:opacity-95 rounded-xl shadow-xs transition-opacity whitespace-nowrap"
                >
                  <span>Follow</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Instagram notification"
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
