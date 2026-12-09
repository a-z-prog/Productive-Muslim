import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  Language,
  TrackerCategoryConfig,
  TrackerSchema,
} from '../types/report';
import { Translations } from '../i18n/translations';

interface SchemaManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  schema: TrackerSchema;
  onUpdateSchema: (next: TrackerSchema) => void;
  onEditCategory: (category: TrackerCategoryConfig) => void;
  onAddCategory: () => void;
  onResetDefaultSchema: () => void;
  lang: Language;
  t: Translations;
}

export const SchemaManagerModal: React.FC<SchemaManagerModalProps> = ({
  isOpen,
  onClose,
  schema,
  onUpdateSchema,
  onEditCategory,
  onAddCategory,
  onResetDefaultSchema,
  lang,
  t,
}) => {
  if (!isOpen) return null;

  const toggleCategoryEnabled = (catId: string) => {
    onUpdateSchema({
      ...schema,
      categories: schema.categories.map((c) =>
        c.id === catId ? { ...c, enabled: !c.enabled } : c
      ),
    });
  };

  const moveCategory = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= schema.categories.length) return;
    const next = [...schema.categories];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdateSchema({ ...schema, categories: next });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="bg-[#136B3D] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <h2 className="text-[18px] font-semibold">
            {lang === 'bn'
              ? 'সেটিংস — বিভাগ ও অপশন সাজান'
              : 'Settings — Categories & Options'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.drawer.close}
            className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddCategory();
              }}
              className="px-4 py-2 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.targets.addCategoryBtn}</span>
            </button>

            <button
              type="button"
              onClick={onResetDefaultSchema}
              className="px-3.5 py-2 rounded-xl border border-[#D4DFD7] hover:bg-[#F4F7F5] text-xs font-medium text-[#3B4A41] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#136B3D]" />
              <span>{t.targets.resetDefaultSchema}</span>
            </button>
          </div>

          {schema.categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] px-4 py-3 flex items-center justify-between gap-3"
            >
              <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cat.enabled}
                  onChange={() => toggleCategoryEnabled(cat.id)}
                  className="w-4 h-4 accent-[#136B3D] rounded cursor-pointer shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[16px] font-semibold text-[#136B3D] truncate">
                    {cat.title}
                  </div>
                  <div className="text-xs text-[#607067]">
                    {lang === 'bn'
                      ? `${cat.fields.filter((f) => f.enabled).length}টি সক্রিয় অপশন`
                      : `${cat.fields.filter((f) => f.enabled).length} active option(s)`}
                  </div>
                </div>
              </label>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveCategory(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                  className="w-8 h-8 rounded-lg hover:bg-white disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveCategory(idx, 1)}
                  disabled={idx === schema.categories.length - 1}
                  aria-label="Move down"
                  className="w-8 h-8 rounded-lg hover:bg-white disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditCategory(cat);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#EEF5F0] hover:bg-[#DCEBDD] text-[#136B3D] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{t.targets.editCategory}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
