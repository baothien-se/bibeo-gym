import { AnimatePresence, motion } from 'framer-motion';

export interface FloatingBurstEvent {
  id: string;
  label: string;
  tone?: 'cyan' | 'amber' | 'rose';
}

export function ParticleBurstOverlay({ events }: { events: FloatingBurstEvent[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex flex-col items-center gap-1">
      <AnimatePresence>
        {events.map((ev) => {
          const color =
            ev.tone === 'amber'
              ? 'text-amber-300 border-amber-400/60 bg-amber-500/20 shadow-[0_0_25px_rgba(245,158,11,0.45)]'
              : ev.tone === 'rose'
                ? 'text-rose-300 border-rose-400/60 bg-rose-500/20 shadow-[0_0_25px_rgba(244,63,94,0.45)]'
                : 'text-cyan-200 border-cyan-400/60 bg-cyan-500/20 shadow-[0_0_25px_rgba(0,240,255,0.45)]';
          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 18, scale: 0.72 }}
              animate={{ opacity: 1, y: -12, scale: 1.05 }}
              exit={{ opacity: 0, y: -42, scale: 0.9 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className={`font-display rounded-xl border px-4 py-1.5 text-sm font-black tracking-wider uppercase backdrop-blur-md ${color}`}
            >
              {ev.label}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
