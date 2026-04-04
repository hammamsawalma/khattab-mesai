import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 30];

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
}

export function TimePicker({ value, onChange, label }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const [h, m] = value ? value.split(':').map(Number) : [-1, -1];

  // Scroll to selected time when opened
  useEffect(() => {
    if (open && listRef.current && h >= 0) {
      const index = h * 2 + (m === 30 ? 1 : 0);
      const itemHeight = 44;
      listRef.current.scrollTop = Math.max(0, index * itemHeight - 88);
    }
  }, [open, h, m]);

  const select = (hour: number, minute: number) => {
    const val = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    onChange(val);
    setOpen(false);
  };

  const display = value || '--:--';

  return (
    <>
      <div>
        <label className="block text-xs text-text-muted mb-1.5 font-medium">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full text-center text-2xl font-bold py-3 px-2 rounded-xl border border-border bg-bg active:border-primary transition-all"
        >
          {display}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end justify-center"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-t-3xl w-full max-w-lg shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <span className="text-base font-bold text-text">{label}</span>
                <button
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-primary px-3 py-1"
                >
                  Tamam
                </button>
              </div>

              {/* Time Grid */}
              <div
                ref={listRef}
                className="max-h-72 overflow-y-auto overscroll-contain px-3 pt-2"
              >
                <div className="grid grid-cols-4 gap-1.5">
                  {HOURS.map((hour) =>
                    MINUTES.map((minute) => {
                      const isSelected = hour === h && minute === m;
                      const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
                      return (
                        <motion.button
                          key={timeStr}
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={() => select(hour, minute)}
                          className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            isSelected
                              ? 'bg-primary text-white shadow-md'
                              : 'bg-gray-50 text-text hover:bg-blue-50'
                          }`}
                        >
                          {timeStr}
                        </motion.button>
                      );
                    })
                  )}
                </div>
                {/* Spacer to ensure last row scrolls above nav bar + safe area */}
                <div style={{ height: 'calc(80px + env(safe-area-inset-bottom, 20px))' }} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
