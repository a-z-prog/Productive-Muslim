import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Language } from '../types/report';
import { formatDigits } from '../utils/dateUtils';

interface StepperRowProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
  lang: Language;
  step?: number;
  max?: number;
  targetHint?: number;
}

export const StepperRow: React.FC<StepperRowProps> = ({
  label,
  value,
  onChange,
  lang,
  step = 1,
  max = 9999,
  targetHint,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  // Split label like "অধ্যয়ন (আয়াত)" so unit in parens is slightly muted just like the screenshot
  const parenIndex = label.indexOf('(');
  const mainText = parenIndex > -1 ? label.slice(0, parenIndex).trim() : label;
  const unitText = parenIndex > -1 ? label.slice(parenIndex) : '';

  const commitEdit = () => {
    setEditing(false);
    const parsed = parseInt(draft.replace(/[^\d]/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(0, Math.min(max, parsed)));
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 py-2.5 min-h-[52px]">
      <div className="min-w-0 flex-1">
        <div className="text-[16px] leading-snug text-[#1D2822] font-normal">
          <span>{mainText}</span>
          {unitText && <span className="text-[#56645C] ml-1">{unitText}</span>}
        </div>
        {targetHint !== undefined && targetHint > 0 && (
          <div className="text-[11px] text-[#6B7B72] mt-0.5 tabular-nums">
            {lang === 'bn'
              ? `দৈনিক লক্ষ্য: ${formatDigits(targetHint, lang)}`
              : `Daily goal: ${targetHint}`}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(0, value - step))}
          className="w-12 h-11 rounded-[12px] bg-[#D7E8D8] hover:bg-[#C6DFC8] active:scale-95 text-[#136B3D] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#136B3D]"
        >
          <Minus className="w-5 h-5 stroke-[2.2]" />
        </button>

        {editing ? (
          <input
            type="number"
            min={0}
            max={max}
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitEdit();
              if (e.key === 'Escape') setEditing(false);
            }}
            className="w-14 h-11 text-center text-[17px] font-semibold text-[#1D2822] bg-[#F1F5F2] rounded-[10px] border border-[#136B3D] outline-none tabular-nums"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(String(value));
              setEditing(true);
            }}
            title={lang === 'bn' ? 'সরাসরি সংখ্যা লিখতে ক্লিক করুন' : 'Click to type number'}
            className="w-14 h-11 flex items-center justify-center text-[18px] font-semibold text-[#1D2822] hover:bg-[#EFF4F0] rounded-[10px] transition-colors tabular-nums cursor-pointer"
          >
            {formatDigits(value, lang)}
          </button>
        )}

        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(Math.min(max, value + step))}
          className="w-12 h-11 rounded-[12px] bg-[#D7E8D8] hover:bg-[#C6DFC8] active:scale-95 text-[#136B3D] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#136B3D]"
        >
          <Plus className="w-5 h-5 stroke-[2.2]" />
        </button>
      </div>
    </div>
  );
};
