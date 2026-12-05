import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface SplashScreenProps {
  visible: boolean;
  onFinish: () => void;
}

const CORNER_ITEMS = [
  {
    id: 'plumbing',
    label: 'Plumber Tools',
    image: '/src/assets/images/cat_plumbing_tools_1796437789340.jpg',
    positionClass: 'top-5 left-4 sm:top-10 sm:left-12',
    initial: { opacity: 0, x: -70, y: -50, rotate: -12, scale: 0.75 },
    animate: { opacity: 1, x: 0, y: 0, rotate: -6, scale: 1 },
    delay: 0.15,
  },
  {
    id: 'electric',
    label: 'Electric Items',
    image: '/src/assets/images/cat_electric_tools_1796437790424.jpg',
    positionClass: 'top-5 right-4 sm:top-10 sm:right-12',
    initial: { opacity: 0, x: 70, y: -50, rotate: 12, scale: 0.75 },
    animate: { opacity: 1, x: 0, y: 0, rotate: 6, scale: 1 },
    delay: 0.3,
  },
  {
    id: 'cleaning',
    label: 'Cleaning Kit',
    image: '/src/assets/images/cat_cleaning_kit_1796437790505.jpg',
    positionClass: 'bottom-5 left-4 sm:bottom-10 sm:left-12',
    initial: { opacity: 0, x: -70, y: 50, rotate: 10, scale: 0.75 },
    animate: { opacity: 1, x: 0, y: 0, rotate: 5, scale: 1 },
    delay: 0.45,
  },
  {
    id: 'appliance',
    label: 'Appliance Care',
    image: '/src/assets/images/cat_appliance_repair_1796437791624.jpg',
    positionClass: 'bottom-5 right-4 sm:bottom-10 sm:right-12',
    initial: { opacity: 0, x: 70, y: 50, rotate: -10, scale: 0.75 },
    animate: { opacity: 1, x: 0, y: 0, rotate: -5, scale: 1 },
    delay: 0.6,
  },
];

export function SplashScreen({ visible, onFinish }: SplashScreenProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onFinish();
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [visible, onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="aurangabad-splash-screen"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          onClick={onFinish}
          role="status"
          aria-live="polite"
          aria-label="Loading Aurangabad Service"
          className="fixed inset-0 z-[80] bg-[#F4F4F5] overflow-hidden flex flex-col items-center justify-center px-6 py-8 select-none cursor-pointer"
        >
          {/* Floating Corner Service Items (Plumbing, Electric, Cleaning, Appliance) */}
          {CORNER_ITEMS.map((item) => (
            <motion.div
              key={item.id}
              initial={item.initial}
              animate={item.animate}
              transition={{
                duration: 0.7,
                delay: item.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`absolute ${item.positionClass} pointer-events-none z-0`}
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 2.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: item.delay,
                }}
                className="w-20 sm:w-28 bg-white/95 border border-zinc-200/90 rounded-2xl p-1.5 sm:p-2 shadow-md flex flex-col items-center gap-1"
              >
                <div className="w-full aspect-[4/3] rounded-xl bg-[#F4F5F7] overflow-hidden flex items-center justify-center p-1">
                  <img
                    src={item.image}
                    alt={item.label}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold text-zinc-700 leading-tight truncate max-w-full">
                  {item.label}
                </span>
              </motion.div>
            </motion.div>
          ))}

          {/* Center Brand Logo, Progress & Highlighted Line */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center text-center max-w-xs sm:max-w-sm w-full space-y-4"
          >
            <div className="w-60 sm:w-80 rounded-3xl overflow-hidden shadow-lg border border-zinc-200/90 bg-[#F4F4F5]">
              <img
                src="/assets/aistudio/aurangabad-service-logo-JJRRLB6u_f7dc6904.png"
                alt="Aurangabad Service"
                className="w-full h-auto object-contain block"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.4 }}
              className="space-y-3 flex flex-col items-center"
            >
              <p className="font-display text-sm sm:text-base font-semibold text-zinc-700 tracking-wide">
                Home Services in Aurangabad
              </p>

              {/* Soft Highlighted Tagline */}
              <motion.p
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.55, duration: 0.4 }}
                className="px-4 py-1.5 rounded-xl bg-amber-100/90 border border-amber-300/80 text-xs sm:text-sm font-semibold text-zinc-900 shadow-2xs"
              >
                lo mene bhi business start kr ly 😂😂
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.05, duration: 0.4 }}
                className="text-xs sm:text-sm font-semibold text-[#0F766E]"
              >
                ab aagya ho to service check krlo hamri 😄
              </motion.p>

              <div className="w-44 h-1.5 bg-zinc-200 rounded-full overflow-hidden mt-1">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 5.8, ease: 'easeInOut' }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full bg-[#0F766E] rounded-full"
                />
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
