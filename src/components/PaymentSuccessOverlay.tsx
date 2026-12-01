import { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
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
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="status"
          aria-live="assertive"
          aria-label="Payment Successful"
          className="fixed inset-0 z-[95] bg-gradient-to-br from-emerald-500 via-emerald-600 to-green-700 text-white flex flex-col items-center justify-center p-6 text-center"
        >
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="max-w-sm w-full flex flex-col items-center"
          >
            {/* Animated White Checkmark Badge */}
            <div className="relative w-24 h-24 rounded-full bg-white shadow-2xl flex items-center justify-center mb-6">
              <motion.div
                initial={{ scale: 0.8, opacity: 0.6 }}
                animate={{ scale: 1.35, opacity: 0 }}
                transition={{ duration: 1.1, repeat: 2, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border-4 border-white/60"
              />
              <svg
                viewBox="0 0 52 52"
                className="w-12 h-12 text-emerald-600"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M14 27.5 L22.5 36 L39 17"
                  stroke="currentColor"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
                />
              </svg>
            </div>

            <motion.h2
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.18, duration: 0.25 }}
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight"
            >
              Payment Successful
            </motion.h2>

            <motion.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.26, duration: 0.25 }}
              className="font-mono text-2xl font-bold mt-3 tabular-nums bg-white/15 px-4 py-1.5 rounded-full border border-white/25"
            >
              ₹{amount} Paid
            </motion.p>

            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.34, duration: 0.25 }}
              className="mt-4 space-y-1 text-emerald-50 text-xs sm:text-sm"
            >
              <p className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Order Verified · Zero Commission</span>
              </p>
              {utr && (
                <p className="font-mono text-xs text-white/90">
                  UPI Ref / UTR: {utr}
                </p>
              )}
              {orderId && (
                <p className="font-mono text-[11px] text-white/80">
                  Order ID: {orderId}
                </p>
              )}
            </motion.div>

            {/* 3-second countdown bar */}
            <div className="w-48 h-1.5 bg-white/25 rounded-full overflow-hidden mt-7">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 3, ease: 'linear' }}
                className="h-full bg-white rounded-full"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
