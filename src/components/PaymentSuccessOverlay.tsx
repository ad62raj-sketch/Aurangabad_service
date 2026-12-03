import { CheckCircle2, Clock, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface PaymentSuccessOverlayProps {
  visible: boolean;
  amount: number;
  utr?: string;
  orderId?: string;
  onComplete: () => void;
}

export function PaymentSuccessOverlay({
  visible,
  amount,
  utr,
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
          aria-label="Order Done and Payment Verification in Progress"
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
                <CheckCircle2 className="w-11 h-11 text-emerald-600" />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Your Order is Done!
              </h2>
              <p className="font-mono text-lg font-bold mt-2 tabular-nums inline-block bg-white/15 px-4 py-1 rounded-full border border-white/25">
                ₹{amount} Booking Confirmed
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5 flex items-start gap-3 text-left">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-sm font-bold text-zinc-900">
                    Payment in Verification Progress
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
                    Your order is done and your payment is in verification progress. It will verify soon.
                  </p>
                </div>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-xs text-zinc-700 space-y-1">
                {orderId && (
                  <p className="font-mono">
                    <span className="text-zinc-500">Order ID:</span>{' '}
                    <strong className="text-zinc-900">{orderId}</strong>
                  </p>
                )}
                {utr && (
                  <p className="font-mono">
                    <span className="text-zinc-500">UPI Ref / UTR:</span>{' '}
                    <strong className="text-zinc-900">{utr}</strong>
                  </p>
                )}
                <p className="inline-flex items-center gap-1 text-[#0F766E] font-semibold pt-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Booking Details Sent to WhatsApp</span>
                </p>
              </div>

              <button
                type="button"
                onClick={onComplete}
                className="w-full py-3.5 px-5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                OK, Got It
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
