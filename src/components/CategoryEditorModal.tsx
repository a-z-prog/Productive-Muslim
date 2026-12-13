import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  FieldType,
  Language,
  PrayerName,
  PrayerSubOptionConfig,
  TrackerCategoryConfig,
  TrackerFieldConfig,
  TrackerSchema,
} from '../types/report';
import { Translations } from '../i18n/translations';
import {
  createDefaultPrayerSubOptions,
  getSubFields,
  PRAYER_ORDER,
} from '../utils/storage';

interface CategoryEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: TrackerCategoryConfig | null; // null = creating a brand-new category
  // দিলে শুধু এই একটি অপশনের স্ক্রিন দেখাবে (বিভাগের নাম ও অন্য অপশন লুকানো থাকবে)
  focusFieldId?: string | null;
  schema: TrackerSchema;
  onSaveCategory: (
    updatedCategory: TrackerCategoryConfig,
    updatedPrayerLabels?: Record<PrayerName, string>,
    updatedPrayerStatusLabels?: TrackerSchema['prayerStatusLabels'],
    updatedPrayerSubOptions?: Record<PrayerName, PrayerSubOptionConfig[]>
  ) => void;
  onDeleteCategory?: (categoryId: string) => void;
  lang: Language;
  t: Translations;
}

function cloneSubOptions(
  source: Record<PrayerName, PrayerSubOptionConfig[]> | undefined,
  lang: Language
): Record<PrayerName, PrayerSubOptionConfig[]> {
  const fallback = createDefaultPrayerSubOptions(lang);
  const src = source || fallback;
  return {
    fajr: (src.fajr || fallback.fajr).map((s) => ({ ...s })),
    dhuhr: (src.dhuhr || fallback.dhuhr).map((s) => ({ ...s })),
    asr: (src.asr || fallback.asr).map((s) => ({ ...s })),
    maghrib: (src.maghrib || fallback.maghrib).map((s) => ({ ...s })),
    isha: (src.isha || fallback.isha).map((s) => ({ ...s })),
  };
}

export const CategoryEditorModal: React.FC<CategoryEditorModalProps> = ({
  isOpen,
  onClose,
  category,
  focusFieldId = null,
  schema,
  onSaveCategory,
  onDeleteCategory,
  lang,
  t,
}) => {
  const [title, setTitle] = useState('');
  const [fields, setFields] = useState<TrackerFieldConfig[]>([]);
  const [prayerLabels, setPrayerLabels] = useState<Record<PrayerName, string>>(
    schema.prayerLabels
  );
  const [prayerStatusLabels, setPrayerStatusLabels] = useState(
    schema.prayerStatusLabels
  );
  const [prayerSubOptions, setPrayerSubOptions] = useState<
    Record<PrayerName, PrayerSubOptionConfig[]>
  >(() => cloneSubOptions(schema.prayerSubOptions, lang));
  const [activePrayerTab, setActivePrayerTab] = useState<PrayerName>('fajr');

  useEffect(() => {
    if (!isOpen) return;
    if (category) {
      setTitle(category.title);
      setFields(category.fields.map((f) => ({ ...f })));
    } else {
      setTitle('');
      setFields([
        {
          id: `field_${Date.now()}`,
          label: '',
          unit: lang === 'bn' ? 'টি' : 'Count',
          type: 'counter',
          step: 1,
          dailyGoal: 0,
          monthlyGoal: 0,
          enabled: true,
        },
      ]);
    }
    setPrayerLabels({ ...schema.prayerLabels });
    setPrayerStatusLabels({ ...schema.prayerStatusLabels });
    setPrayerSubOptions(cloneSubOptions(schema.prayerSubOptions, lang));
    setActivePrayerTab('fajr');
  }, [isOpen, category, schema, lang]);

  if (!isOpen) return null;

  const hasPrayerBlock = fields.some((f) => f.type === 'prayers');

  const updateSubOption = (
    prayer: PrayerName,
    idx: number,
    patch: Partial<PrayerSubOptionConfig>
  ) => {
    setPrayerSubOptions((prev) => ({
      ...prev,
      [prayer]: prev[prayer].map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveSubOption = (prayer: PrayerName, idx: number, dir: -1 | 1) => {
    setPrayerSubOptions((prev) => {
      const list = [...prev[prayer]];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...prev, [prayer]: list };
    });
  };

  const removeSubOption = (prayer: PrayerName, idx: number) => {
    setPrayerSubOptions((prev) => ({
      ...prev,
      [prayer]: prev[prayer].filter((_, i) => i !== idx),
    }));
  };

  const addSubOption = (prayer: PrayerName) => {
    setPrayerSubOptions((prev) => ({
      ...prev,
      [prayer]: [
        ...prev[prayer],
        {
          id: `${prayer}_sub_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          label: lang === 'bn' ? 'নতুন সাব-অপশন' : 'New Sub-option',
          enabled: true,
        },
      ],
    }));
  };

  const updateField = (idx: number, patch: Partial<TrackerFieldConfig>) => {
    setFields((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    );
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeField = (idx: number) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  // প্রতিটি অপশনের নিজের সাব-অপশন (নিজস্ব নাম, ইউনিট, ধরণ, ধাপ)
  const newSubField = (): TrackerFieldConfig => ({
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    unit: lang === 'bn' ? 'টি' : 'Count',
    type: 'counter',
    step: 1,
    dailyGoal: 0,
    monthlyGoal: 0,
    enabled: true,
  });

  const addSubField = (idx: number) => {
    setFields((prev) =>
      prev.map((f, i) =>
        i === idx ? { ...f, subFields: [...getSubFields(f), newSubField()] } : f
      )
    );
  };

  const updateSubField = (
    idx: number,
    sIdx: number,
    patch: Partial<TrackerFieldConfig>
  ) => {
    setFields((prev) =>
      prev.map((f, i) =>
        i === idx
          ? {
              ...f,
              subFields: getSubFields(f).map((s, j) =>
                j === sIdx ? { ...s, ...patch } : s
              ),
            }
          : f
      )
    );
  };

  const removeSubField = (idx: number, sIdx: number) => {
    setFields((prev) =>
      prev.map((f, i) =>
        i === idx
          ? { ...f, subFields: getSubFields(f).filter((_, j) => j !== sIdx) }
          : f
      )
    );
  };

  const addField = () => {
    setFields((prev) => [
      ...prev,
      {
        id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: '',
        unit: lang === 'bn' ? 'টি' : 'Count',
        type: 'counter',
        step: 1,
        dailyGoal: 0,
        monthlyGoal: 0,
        enabled: true,
      },
    ]);
  };

  const handleSave = () => {
    const cleanTitle = title.trim() || (lang === 'bn' ? 'নতুন বিভাগ' : 'New Category');
    const cleanFields = fields
      .filter((f) => f.type === 'prayers' || f.label.trim().length > 0)
      .map((f) => ({
        ...f,
        label: f.label.trim(),
        unit: f.unit.trim(),
        step: Math.max(1, Number(f.step) || 1),
        dailyGoal: Math.max(0, Number(f.dailyGoal) || 0),
        monthlyGoal: Math.max(0, Number(f.monthlyGoal) || 0),
        subFields: getSubFields(f)
          .filter((s) => s.label.trim().length > 0)
          .map((s) => ({
            ...s,
            label: s.label.trim(),
            unit: s.unit.trim(),
            step: Math.max(1, Number(s.step) || 1),
          })),
      }));

    const cleanSubOptions = PRAYER_ORDER.reduce((acc, prayer) => {
      acc[prayer] = prayerSubOptions[prayer]
        .filter((s) => s.label.trim().length > 0)
        .map((s) => ({ ...s, label: s.label.trim() }));
      return acc;
    }, {} as Record<PrayerName, PrayerSubOptionConfig[]>);

    const nextCategory: TrackerCategoryConfig = {
      id: category ? category.id : `cat_${Date.now()}`,
      title: cleanTitle,
      enabled: category ? category.enabled : true,
      fields: cleanFields,
    };

    onSaveCategory(
      nextCategory,
      hasPrayerBlock ? prayerLabels : undefined,
      hasPrayerBlock ? prayerStatusLabels : undefined,
      hasPrayerBlock ? cleanSubOptions : undefined
    );
    onClose();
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

      <div className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#136B3D] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <h2 className="text-[18px] font-semibold">
            {focusFieldId
              ? lang === 'bn'
                ? 'অপশন সম্পাদনা'
                : 'Edit Option'
              : category
              ? `${t.targets.editCategory}: ${category.title}`
              : t.targets.addCategoryBtn}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.targets.cancelBtn}
            className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Category Title */}
          {!focusFieldId && (
          <div>
            <label className="block text-sm font-semibold text-[#136B3D] mb-1.5">
              {t.targets.categoryNameLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: কুরআন' : 'e.g. Quran'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#D4DFD7] focus:border-[#136B3D] focus:bg-white outline-none text-[16px] font-semibold text-[#1D2822]"
            />
          </div>
          )}

          {/* Prayer Labels & Sub-Options Editor if this category contains 5 daily prayers */}
          {hasPrayerBlock &&
            (!focusFieldId ||
              fields.some((f) => f.id === focusFieldId && f.type === 'prayers')) && (
            <div className="bg-[#F6FAF7] border border-[#DCE8DF] rounded-2xl p-4 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#136B3D] mb-2">
                  {t.targets.prayerNamesEditTitle}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PRAYER_ORDER.map((p) => (
                    <input
                      key={p}
                      type="text"
                      value={prayerLabels[p]}
                      onChange={(e) =>
                        setPrayerLabels((prev) => ({ ...prev, [p]: e.target.value }))
                      }
                      className="px-2.5 py-2 rounded-xl bg-white border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-sm font-medium text-center"
                    />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#136B3D] mb-2">
                  {t.targets.prayerStatusesEditTitle}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['jamaat', 'alone', 'qaza'] as const).map((st) => (
                    <input
                      key={st}
                      type="text"
                      value={prayerStatusLabels[st]}
                      onChange={(e) =>
                        setPrayerStatusLabels((prev) => ({
                          ...prev,
                          [st]: e.target.value,
                        }))
                      }
                      className="px-2.5 py-2 rounded-xl bg-white border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-sm font-medium text-center"
                    />
                  ))}
                </div>
              </div>

              {/* Per-Waqt Sub-Options Editor */}
              <div className="pt-2 border-t border-[#DCE8DF]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-sm font-semibold text-[#136B3D]">
                    {lang === 'bn'
                      ? 'প্রতিটি ওয়াক্তের সাব-অপশন (হ্যাঁ / না)'
                      : 'Waqt Sub-options (Yes / No)'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => addSubOption(activePrayerTab)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#D7E8D8] hover:bg-[#C6DFC8] text-[#136B3D] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'সাব-অপশন যোগ' : 'Add Sub-option'}</span>
                  </button>
                </div>

                {/* 5 Waqt Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2.5">
                  {PRAYER_ORDER.map((p) => {
                    const active = activePrayerTab === p;
                    const count = prayerSubOptions[p].filter((s) => s.enabled).length;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setActivePrayerTab(p)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#136B3D] text-white'
                            : 'bg-white border border-[#D4DFD7] text-[#3B4A41] hover:bg-[#EEF5F0]'
                        }`}
                      >
                        {prayerLabels[p]} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Active Waqt Sub-options List */}
                <div className="space-y-2">
                  {prayerSubOptions[activePrayerTab].map((sub, sIdx) => (
                    <div
                      key={sub.id}
                      className="flex items-center gap-2 bg-white border border-[#DCE6DF] rounded-xl px-2.5 py-2"
                    >
                      <input
                        type="checkbox"
                        checked={sub.enabled}
                        onChange={(e) =>
                          updateSubOption(activePrayerTab, sIdx, {
                            enabled: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#136B3D] rounded cursor-pointer shrink-0"
                        aria-label="Enable sub-option"
                      />
                      <input
                        type="text"
                        value={sub.label}
                        onChange={(e) =>
                          updateSubOption(activePrayerTab, sIdx, {
                            label: e.target.value,
                          })
                        }
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: সুন্নতে মুয়াক্কাদা (২)'
                            : 'e.g. Sunnah Muakkadah (2)'
                        }
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F8FBF9] border border-[#DCE6DF] focus:border-[#136B3D] focus:bg-white outline-none text-sm text-[#1D2822]"
                      />
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSubOption(activePrayerTab, sIdx, -1)}
                          disabled={sIdx === 0}
                          aria-label="Move sub-option up"
                          className="w-7 h-7 rounded-lg hover:bg-[#F0F5F1] disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSubOption(activePrayerTab, sIdx, 1)}
                          disabled={
                            sIdx === prayerSubOptions[activePrayerTab].length - 1
                          }
                          aria-label="Move sub-option down"
                          className="w-7 h-7 rounded-lg hover:bg-[#F0F5F1] disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSubOption(activePrayerTab, sIdx)}
                          aria-label="Delete sub-option"
                          className="w-7 h-7 rounded-lg hover:bg-red-50 text-[#7A8A80] hover:text-red-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {prayerSubOptions[activePrayerTab].length === 0 && (
                    <div className="text-xs text-[#6B7971] py-2 text-center">
                      {lang === 'bn'
                        ? 'এই ওয়াক্তের কোনো সাব-অপশন নেই। "+ সাব-অপশন যোগ" চাপুন।'
                        : 'No sub-options for this waqt yet.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Options / Fields List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#136B3D]">
                {lang === 'bn' ? 'এই বিভাগের অপশন ও ইউনিটসমূহ' : 'Options & Units'}
              </h3>
              {!focusFieldId && (
                <button
                  type="button"
                  onClick={addField}
                  className="px-3 py-1.5 rounded-xl bg-[#D7E8D8] hover:bg-[#C6DFC8] text-[#136B3D] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.targets.addOptionBtn}</span>
                </button>
              )}
            </div>

            {fields.map((field, idx) => {
              if (focusFieldId && field.id !== focusFieldId) return null;
              const isPrayers = field.type === 'prayers';
              return (
                <div
                  key={field.id}
                  className="rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#3B4A41] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.enabled}
                        onChange={(e) =>
                          updateField(idx, { enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#136B3D] rounded cursor-pointer"
                      />
                      <span>
                        {isPrayers
                          ? t.targets.typePrayers
                          : lang === 'bn'
                          ? `অপশন #${idx + 1}`
                          : `Option #${idx + 1}`}
                      </span>
                    </label>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="w-8 h-8 rounded-lg hover:bg-white disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        aria-label="Move down"
                        className="w-8 h-8 rounded-lg hover:bg-white disabled:opacity-30 text-[#495950] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      {!isPrayers && (
                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          aria-label="Remove option"
                          className="w-8 h-8 rounded-lg hover:bg-red-50 text-[#7A8A80] hover:text-red-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {!isPrayers && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                            {t.targets.optionNameLabel}
                          </label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) =>
                              updateField(idx, { label: e.target.value })
                            }
                            placeholder={lang === 'bn' ? 'যেমন: অধ্যয়ন' : 'e.g. Study'}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-sm"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                            {t.targets.unitLabel}
                          </label>
                          <input
                            type="text"
                            value={field.unit}
                            disabled={field.type === 'checkbox'}
                            onChange={(e) =>
                              updateField(idx, { unit: e.target.value })
                            }
                            placeholder={t.targets.unitPlaceholder}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4DFD7] focus:border-[#136B3D] disabled:bg-[#EFF4F0] disabled:text-[#8E9C93] outline-none text-sm"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                            {t.targets.typeLabel}
                          </label>
                          <select
                            value={field.type}
                            onChange={(e) =>
                              updateField(idx, {
                                type: e.target.value as FieldType,
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#D4DFD7] outline-none text-sm"
                          >
                            <option value="counter">{t.targets.typeCounter}</option>
                            <option value="checkbox">{t.targets.typeCheckbox}</option>
                          </select>
                        </div>
                      </div>

                      {field.type === 'counter' && (
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                              {t.targets.stepLabel}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={field.step}
                              onChange={(e) =>
                                updateField(idx, {
                                  step: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#D4DFD7] outline-none text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                              {t.targets.dailyGoalLabel}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={field.dailyGoal}
                              onChange={(e) =>
                                updateField(idx, {
                                  dailyGoal: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#D4DFD7] outline-none text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                              {t.targets.monthlyGoalLabel}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={field.monthlyGoal}
                              onChange={(e) =>
                                updateField(idx, {
                                  monthlyGoal: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#D4DFD7] outline-none text-sm tabular-nums"
                            />
                          </div>
                        </div>
                      )}

                      {/* অপশনের নিজস্ব সাব-অপশন */}
                      <div className="pt-3 border-t border-[#E5EBE6] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#3B4A41]">
                              {lang === 'bn' ? 'সাব-অপশন' : 'Sub-options'}
                            </div>
                            <div className="text-[11px] text-[#7A8A80]">
                              {lang === 'bn'
                                ? 'যেমন: সুন্নত, ফরজ। প্রতিটির নিজের ইউনিট, ধরণ ও ধাপ থাকবে।'
                                : 'e.g. Sunnah, Fard. Each has its own unit, type and step.'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addSubField(idx)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#D7E8D8] hover:bg-[#C6DFC8] text-[#136B3D] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'bn' ? 'সাব-অপশন যোগ' : 'Add sub-option'}</span>
                          </button>
                        </div>

                        {getSubFields(field).map((sub, sIdx) => (
                          <div
                            key={sub.id}
                            className="rounded-xl bg-white border border-[#DCE6DF] p-2.5 space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={sub.enabled}
                                onChange={(e) =>
                                  updateSubField(idx, sIdx, { enabled: e.target.checked })
                                }
                                className="w-4 h-4 accent-[#136B3D] rounded cursor-pointer shrink-0"
                                aria-label="Enable sub-option"
                              />
                              <input
                                type="text"
                                value={sub.label}
                                onChange={(e) =>
                                  updateSubField(idx, sIdx, { label: e.target.value })
                                }
                                placeholder={lang === 'bn' ? 'যেমন: সুন্নত' : 'e.g. Sunnah'}
                                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F8FBF9] border border-[#DCE6DF] focus:border-[#136B3D] focus:bg-white outline-none text-sm text-[#1D2822]"
                              />
                              <button
                                type="button"
                                onClick={() => removeSubField(idx, sIdx)}
                                aria-label="Delete sub-option"
                                className="w-7 h-7 rounded-lg hover:bg-red-50 text-[#7A8A80] hover:text-red-600 flex items-center justify-center cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div
                              className={`grid gap-2 pl-6 ${
                                sub.type === 'counter' ? 'grid-cols-3' : 'grid-cols-2'
                              }`}
                            >
                              <div>
                                <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                                  {t.targets.unitLabel}
                                </label>
                                <input
                                  type="text"
                                  value={sub.unit}
                                  disabled={sub.type === 'checkbox'}
                                  onChange={(e) =>
                                    updateSubField(idx, sIdx, { unit: e.target.value })
                                  }
                                  placeholder={t.targets.unitPlaceholder}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#D4DFD7] focus:border-[#136B3D] disabled:bg-[#EFF4F0] disabled:text-[#8E9C93] outline-none text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                                  {t.targets.typeLabel}
                                </label>
                                <select
                                  value={sub.type}
                                  onChange={(e) =>
                                    updateSubField(idx, sIdx, {
                                      type: e.target.value as FieldType,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#D4DFD7] outline-none text-sm"
                                >
                                  <option value="counter">{t.targets.typeCounter}</option>
                                  <option value="checkbox">{t.targets.typeCheckbox}</option>
                                </select>
                              </div>
                              {sub.type === 'counter' && (
                                <div>
                                  <label className="block text-[11px] font-medium text-[#5A6A61] mb-1">
                                    {t.targets.stepLabel}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={sub.step}
                                    onChange={(e) =>
                                      updateSubField(idx, sIdx, {
                                        step: Math.max(1, Number(e.target.value) || 1),
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#D4DFD7] outline-none text-sm tabular-nums"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        ))}

                        {getSubFields(field).length === 0 && (
                          <div className="text-xs text-[#6B7971] text-center py-1">
                            {lang === 'bn'
                              ? 'এই অপশনের কোনো সাব-অপশন নেই।'
                              : 'No sub-options for this option yet.'}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-[#E5EBE6] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div>
            {category && onDeleteCategory && !hasPrayerBlock && !focusFieldId && (
              <button
                type="button"
                onClick={() => {
                  onDeleteCategory(category.id);
                  onClose();
                }}
                className="px-3.5 py-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.targets.deleteCategoryBtn}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#D4DFD7] hover:bg-white text-[#3E4C44] text-sm font-medium cursor-pointer"
            >
              {t.targets.cancelBtn}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{t.targets.saveChangesBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
