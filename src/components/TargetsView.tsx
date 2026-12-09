import React, { useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Plus, Tag, Trash2, X } from 'lucide-react';
import { Language, TargetPerson } from '../types/report';
import { Translations } from '../i18n/translations';
import { formatShortDate, getTodayStr } from '../utils/dateUtils';

interface TargetsViewProps {
  peopleTargets: TargetPerson[];
  selectedTagFilter: string;
  onSavePerson: (person: TargetPerson) => void;
  onDeletePerson: (id: string) => void;
  lang: Language;
  t: Translations;
}

export const TargetsView: React.FC<TargetsViewProps> = ({
  peopleTargets,
  selectedTagFilter,
  onSavePerson,
  onDeletePerson,
  lang,
  t,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCreatedAt, setEditingCreatedAt] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [addedDate, setAddedDate] = useState<string | null>(getTodayStr());
  const [contactDate, setContactDate] = useState<string | null>(null);

  const addedDateRef = useRef<HTMLInputElement>(null);
  const contactDateRef = useRef<HTMLInputElement>(null);

  const existingTags = useMemo(() => {
    const seen = new Set<string>();
    peopleTargets.forEach((p) => {
      const cleaned = (p.tag || '').trim();
      if (cleaned) seen.add(cleaned);
    });
    return Array.from(seen);
  }, [peopleTargets]);

  const filteredList = useMemo(() => {
    if (selectedTagFilter === 'all') return peopleTargets;
    return peopleTargets.filter((p) => (p.tag || '').trim() === selectedTagFilter);
  }, [peopleTargets, selectedTagFilter]);

  const openNewSheet = () => {
    setEditingId(null);
    setEditingCreatedAt(null);
    setName('');
    setTag(selectedTagFilter !== 'all' ? selectedTagFilter : '');
    setAddedDate(getTodayStr());
    setContactDate(null);
    setSheetOpen(true);
  };

  const openEditSheet = (person: TargetPerson) => {
    setEditingId(person.id);
    setEditingCreatedAt(person.createdAt);
    setName(person.name);
    setTag(person.tag || '');
    setAddedDate(person.addedDate);
    setContactDate(person.contactDate);
    setSheetOpen(true);
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const trimmedTag = tag.trim().slice(0, 60);
    const normalizedLower = trimmedTag.toLowerCase();
    const inferredCategory =
      normalizedLower.includes('কর্মী') || normalizedLower.includes('worker')
        ? 'worker'
        : normalizedLower.includes('রুকন') || normalizedLower.includes('rukon')
        ? 'rukon'
        : 'dawah';

    const item: TargetPerson = {
      id: editingId || `person_${Date.now()}`,
      name: trimmedName,
      tag: trimmedTag,
      category: inferredCategory,
      addedDate,
      contactDate,
      createdAt: editingCreatedAt || new Date().toISOString(),
    };
    onSavePerson(item);
    setSheetOpen(false);
  };

  const openNativeDatePicker = (ref: React.RefObject<HTMLInputElement | null>) => {
    const el = ref.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // fallback to click/focus
      }
    }
    el.focus();
    el.click();
  };

  const getInitialChar = (personName: string) => {
    const trimmed = personName.trim();
    if (!trimmed) return '?';
    return Array.from(trimmed)[0];
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4 pb-32 lg:px-8 lg:pt-8 lg:pb-16 min-h-[calc(100vh-180px)] flex flex-col">
      {filteredList.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
          <p className="text-[16px] text-[#45524B] leading-relaxed max-w-sm">
            {selectedTagFilter === 'all' ? (
              <>
                {t.targetList.emptyAllLine1}
                <br />
                {t.targetList.emptyLine2}
              </>
            ) : lang === 'bn' ? (
              <>
                "{selectedTagFilter}" {t.targetList.emptyTagLine1}
                <br />
                {t.targetList.emptyLine2}
              </>
            ) : (
              <>
                {t.targetList.emptyTagLine1}
                <br />
                {t.targetList.emptyLine2}
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredList.map((person) => {
            const isContacted = Boolean(person.contactDate);
            const personTag = (person.tag || '').trim();
            return (
              <button
                key={person.id}
                type="button"
                onClick={() => openEditSheet(person)}
                className="w-full text-left bg-white hover:bg-[#FAFDFB] rounded-[20px] p-4 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)] flex items-start gap-4 transition-colors cursor-pointer"
              >
                {/* Circular Mint Avatar */}
                <div className="w-11 h-11 rounded-full bg-[#A7F3C4] text-[#0E4A29] font-bold text-[18px] flex items-center justify-center shrink-0 mt-0.5">
                  {getInitialChar(person.name)}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="text-[17px] font-bold text-[#1A241E] truncate">
                    {person.name}
                  </div>

                  {/* Status + Optional Editable Tag Badges */}
                  <div className="mt-1.5 mb-2 flex flex-wrap items-center gap-1.5">
                    {isContacted ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#A7F3C4] text-[#0E4A29] text-[13px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'সম্পন্ন' : 'Contacted'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#BFE8FB] text-[#0B4A6F] text-[13px] font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'বাকি' : 'Pending'}</span>
                      </span>
                    )}

                    {personTag && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#175835] border border-[#CBE0D2] text-[12px] font-semibold max-w-full truncate">
                        <Tag className="w-3 h-3 shrink-0" />
                        <span className="truncate">{personTag}</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-0.5 text-[14px] text-[#58655E]">
                    <div>
                      {lang === 'bn' ? 'টার্গেটভুক্ত: ' : 'Added: '}
                      {person.addedDate
                        ? formatShortDate(person.addedDate, lang)
                        : '—'}
                    </div>
                    <div>
                      {lang === 'bn' ? 'যোগাযোগ: ' : 'Contact: '}
                      {person.contactDate
                        ? formatShortDate(person.contactDate, lang)
                        : '—'}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Mint-green Floating Action Button (`+ নতুন টার্গেট`) */}
      <button
        type="button"
        onClick={openNewSheet}
        className="fixed bottom-[88px] right-4 lg:bottom-8 lg:right-8 z-30 h-14 px-5 rounded-[18px] bg-[#A7F3C4] hover:bg-[#93EBB5] active:scale-95 text-[#0F4A28] font-semibold text-[16px] flex items-center gap-2 shadow-[0_6px_18px_rgba(19,107,61,0.18)] transition-all cursor-pointer no-print"
      >
        <Plus className="w-5 h-5 stroke-[2.4]" />
        <span>{t.targetList.newTargetBtn}</span>
      </button>

      {/* Bottom Sheet Modal (`নতুন টার্গেট` / `টার্গেট সম্পাদনা`) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setSheetOpen(false)}
          />

          <div className="relative z-10 w-full sm:max-w-md bg-[#FAFBF9] rounded-t-[28px] sm:rounded-[28px] px-5 pt-3 pb-6 shadow-2xl">
            {/* Grab Handle */}
            <div className="w-10 h-1 bg-[#49554E]/75 rounded-full mx-auto mb-5" />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[21px] font-bold text-[#1A241E]">
                {editingId
                  ? t.targetList.sheetEditTitle
                  : t.targetList.sheetNewTitle}
              </h2>

              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    onDeletePerson(editingId);
                    setSheetOpen(false);
                  }}
                  aria-label={t.targetList.deleteBtn}
                  className="px-3 py-1.5 rounded-xl hover:bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.targetList.deleteBtn}</span>
                </button>
              )}
            </div>

            {/* Name Input */}
            <div className="mb-3.5">
              <input
                type="text"
                autoFocus
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                }}
                placeholder={t.targetList.namePlaceholder}
                className="w-full h-14 px-4 rounded-[14px] bg-white border border-[#B8C4BC] focus:border-[#136B3D] focus:ring-1 focus:ring-[#136B3D] outline-none text-[16px] text-[#1D2822] placeholder:text-[#5C6A62]"
              />
            </div>

            {/* Editable Free-Text Tag Input */}
            <div className="mb-4">
              <div className="relative flex items-center">
                <Tag className="w-4 h-4 text-[#5C6A62] absolute left-4 pointer-events-none" />
                <input
                  type="text"
                  maxLength={60}
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  placeholder={t.targetList.tagPlaceholder}
                  className="w-full h-12 pl-10 pr-10 rounded-[14px] bg-white border border-[#B8C4BC] focus:border-[#136B3D] focus:ring-1 focus:ring-[#136B3D] outline-none text-[15px] text-[#1D2822] placeholder:text-[#6E7C73]"
                />
                {tag && (
                  <button
                    type="button"
                    onClick={() => setTag('')}
                    aria-label="Clear tag"
                    className="absolute right-2.5 w-7 h-7 rounded-full hover:bg-[#EAEFEA] text-[#5C6A62] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {existingTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {existingTags.map((prevTag) => {
                    const isSelected = tag.trim() === prevTag;
                    return (
                      <button
                        key={prevTag}
                        type="button"
                        onClick={() => setTag(isSelected ? '' : prevTag)}
                        className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#D3E7D5] border-[#136B3D] text-[#113D23]'
                            : 'bg-white border-[#D4DFD7] text-[#45524B] hover:bg-[#F3F7F4]'
                        }`}
                      >
                        {prevTag}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Date Row 1: টার্গেটভুক্ত করার তারিখ */}
            <div className="flex items-center justify-between gap-3 py-3">
              <button
                type="button"
                onClick={() => openNativeDatePicker(addedDateRef)}
                className="flex items-center gap-3.5 text-left flex-1 cursor-pointer"
              >
                <Calendar className="w-5 h-5 text-[#49554E] shrink-0" />
                <div>
                  <div className="text-[16px] font-medium text-[#1D2822]">
                    {t.targetList.addedDateLabel}
                  </div>
                  <div className="text-[14px] text-[#5B6860] mt-0.5">
                    {addedDate
                      ? formatShortDate(addedDate, lang)
                      : t.targetList.notSelected}
                  </div>
                </div>
              </button>
              <input
                ref={addedDateRef}
                type="date"
                value={addedDate || ''}
                onChange={(e) => setAddedDate(e.target.value || null)}
                className="sr-only"
                tabIndex={-1}
              />
              {addedDate && (
                <button
                  type="button"
                  onClick={() => setAddedDate(null)}
                  aria-label="Clear added date"
                  className="w-9 h-9 rounded-full hover:bg-[#EAEFEA] text-[#49554E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Date Row 2: যোগাযোগের তারিখ */}
            <div className="flex items-center justify-between gap-3 py-3 mb-5">
              <button
                type="button"
                onClick={() => openNativeDatePicker(contactDateRef)}
                className="flex items-center gap-3.5 text-left flex-1 cursor-pointer"
              >
                <Calendar className="w-5 h-5 text-[#49554E] shrink-0" />
                <div>
                  <div className="text-[16px] font-medium text-[#1D2822]">
                    {t.targetList.contactDateLabel}
                  </div>
                  <div className="text-[14px] text-[#5B6860] mt-0.5">
                    {contactDate
                      ? formatShortDate(contactDate, lang)
                      : t.targetList.notSelected}
                  </div>
                </div>
              </button>
              <input
                ref={contactDateRef}
                type="date"
                value={contactDate || ''}
                onChange={(e) => setContactDate(e.target.value || null)}
                className="sr-only"
                tabIndex={-1}
              />
              {contactDate && (
                <button
                  type="button"
                  onClick={() => setContactDate(null)}
                  aria-label="Clear contact date"
                  className="w-9 h-9 rounded-full hover:bg-[#EAEFEA] text-[#49554E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Primary Save CTA */}
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="w-full h-[52px] rounded-full bg-[#136B3D] hover:bg-[#0E5430] disabled:opacity-50 text-white font-semibold text-[16px] transition-colors cursor-pointer"
            >
              {t.targetList.saveBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
