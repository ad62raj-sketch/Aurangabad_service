import { useEffect, useRef } from 'react';
import { PartyPopper, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ConfettiCelebrationProps {
  visible: boolean;
  couponCode: string;
  discountAmount: number;
  onClose: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  opacity: number;
}

const CONFETTI_COLORS = [
  '#0F766E',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#3B82F6',
  '#EC4899',
  '#8B5CF6',
  '#F97316',
];

export function ConfettiCelebration({
  visible,
  couponCode,
  discountAmount,
  onClose,
}: ConfettiCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const closeTimer = window.setTimeout(() => {
      onClose();
    }, 3800);
    return () => window.clearTimeout(closeTimer);
  }, [visible, onClose]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const pieces: ConfettiPiece[] = [];

    const spawnBurst = (fromLeft: boolean, count: number) => {
      const originX = fromLeft ? -10 : w + 10;
      const originY = h * 0.62;
      for (let i = 0; i < count; i++) {
        const angle = fromLeft
          ? -Math.PI / 2.2 + (Math.random() - 0.15) * 0.85
          : -Math.PI + Math.PI / 2.2 - (Math.random() - 0.15) * 0.85;
        const speed = 10 + Math.random() * 14;
        pieces.push({
          x: originX,
          y: originY + (Math.random() - 0.5) * 120,
          vx: Math.cos(angle) * speed * (w < 640 ? 0.72 : 1.05),
          vy: Math.sin(angle) * speed - Math.random() * 4,
          width: 7 + Math.random() * 7,
          height: 4 + Math.random() * 5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.12,
          opacity: 1,
        });
      }
    };

    // Dual bursts from left and right edges
    spawnBurst(true, 75);
    spawnBurst(false, 75);

    const secondBurstTimer = window.setTimeout(() => {
      spawnBurst(true, 45);
      spawnBurst(false, 45);
    }, 260);

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let activeCount = 0;
      for (const p of pieces) {
        p.vy += 0.34; // gravity
        p.vx *= 0.985; // air drag
        p.vy *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tiltAngle += p.tiltSpeed;

        if (elapsed > 2400) {
          p.opacity = Math.max(0, p.opacity - 0.025);
        }

        if (p.opacity > 0.02 && p.y < window.innerHeight + 60) {
          activeCount += 1;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.scale(1, Math.cos(p.tiltAngle));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
          ctx.restore();
        }
      }

      if (activeCount > 0 && elapsed < 4200) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(secondBurstTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 z-[80] pointer-events-none"
          />

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Coupon discount applied celebration"
            className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white border border-emerald-200 rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl overflow-hidden"
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close celebration popup"
                className="absolute top-3 right-3 p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-[#0F766E] flex items-center justify-center mx-auto mb-3">
                <PartyPopper className="w-7 h-7" />
              </div>

              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Coupon Applied</span>
              </p>

              <h3 className="font-display text-2xl font-bold text-zinc-900 mt-1">
                Congratulations! 🎉
              </h3>

              <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-[#0F766E]">
                <span>{couponCode}</span>
              </div>

              <p className="font-mono text-3xl font-extrabold text-[#0F766E] mt-3 tabular-nums">
                ₹{discountAmount} OFF
              </p>

              <p className="text-sm text-zinc-600 mt-1.5">
                You saved <strong className="text-zinc-900">₹{discountAmount}</strong> on this booking!
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer"
              >
                Awesome, Continue
              </button>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
