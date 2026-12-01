import { ExternalLink, Instagram, Sparkles, X } from 'lucide-react';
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ig-follow-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white border border-zinc-200 rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl"
          >
            <div className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] px-5 py-5 text-white relative">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Instagram popup"
                className="absolute top-3 right-3 p-1.5 text-white/85 hover:text-white hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3">
                <Instagram className="w-6 h-6 text-white" />
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Aurangabad Service Family</span>
              </p>

              <h3 id="ig-follow-modal-title" className="font-display text-lg font-bold mt-1">
                Follow Us on Instagram
              </h3>
            </div>

            <div className="p-5 space-y-4 text-center">
              <p className="text-sm text-zinc-700 leading-relaxed">
                Latest update offers aur Aurangabad Service ke family se jude rehne ke liye humari Instagram ID ko follow karein!
              </p>

              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono font-bold text-zinc-900">
                <Instagram className="w-4 h-4 text-[#E1306C]" />
                <span>@{INSTAGRAM_HANDLE}</span>
              </div>

              <div className="space-y-2 pt-1">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] hover:opacity-95 rounded-xl shadow-md transition-opacity"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Follow @{INSTAGRAM_HANDLE}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
