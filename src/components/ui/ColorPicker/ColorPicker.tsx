import { CARD_COLORS } from '@/domain/constants';
import type { CardColor } from '@/types/crm';

interface ColorPickerProps {
  value: CardColor;
  onChange: (color: CardColor) => void;
  size?: 'sm' | 'md';
}

const COLOR_KEYS: CardColor[] = ['white', 'amber', 'sand', 'sage', 'ice', 'coral'];

export function ColorPicker({ value, onChange, size = 'md' }: ColorPickerProps) {
  const dim = size === 'sm' ? 'h-5 w-5' : 'h-7 w-7';
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Kart rengi">
      {COLOR_KEYS.map((key) => {
        const meta = CARD_COLORS[key];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Kart rengi: ${meta.label}`}
            title={meta.label}
            onClick={() => onChange(key)}
            style={{ backgroundColor: meta.swatch }}
            className={`${dim} rounded-full border transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
              active
                ? 'scale-110 border-[#1D1D1D] ring-2 ring-[#F39211] dark:border-white'
                : 'border-zinc-300 hover:scale-105 dark:border-zinc-600'
            }`}
          />
        );
      })}
    </div>
  );
}
