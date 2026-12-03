import { Banknote, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface PaymentSuccessOverlayProps {
  visible: boolean;
  amount: number;
  orderId?: string;
  onComplete: () => void;
}

export function PaymentSuccessOverlay({
  visible,
  amount,
  orderId,
  onComplete,
}: PaymentSuccessOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Booking Confirmed"
          className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative max-w-md w-full bg-white rounded-3xl shadow-2xl border border-emerald-200 overflow-hidden text-center"
          >
            <button
              type="button"
              onClick={onComplete}
              aria-label="Close popup"
              className="absolute top-3.5 right-3.5 z-10 p-1.5 text-white/90 hover:text-white hover:bg-white/20 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-green-700 px-6 pt-8 pb-6 text-white">
              <div className="w-20 h-20 rounded-full bg-white shadow-xl flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600" />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Thanks for Booking!
              </h2>
              <p className="text-base sm:text-lg font-bold mt-2 text-emerald-50">
                Your booking will be done ✅
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3.5 flex items-start gap-3 text-left">
                <Banknote className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-sm font-bold text-zinc-900">
                    Cash on Service — ₹{amount}
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
                    Thanks for booking, your booking will be done ✅. Pay cash directly after your service is completed.
                  </p>
                </div>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-xs text-zinc-700 space-y-1">
                {orderId && (
                  <p className="font-mono">
                    <span className="text-zinc-500">Booking ID:</span>{' '}
                    <strong className="text-zinc-900">{orderId}</strong>
                  </p>
                )}
                <p className="inline-flex items-center gap-1 text-[#0F766E] font-semibold pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Booking Details Sent on WhatsApp</span>
                </p>
              </div>

              <button
                type="button"
                onClick={onComplete}
                className="w-full py-3.5 px-5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                OK, Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
