import { jsPDF } from 'jspdf';
import {
  DailyLog,
  Language,
  TargetPerson,
  TrackerFieldConfig,
  TrackerSchema,
  UserProfile,
} from '../types/report';
import {
  formatDigits,
  formatMonthYear,
  formatShortDate,
  getDaysInMonth,
  getTodayStr,
} from './dateUtils';
import { getLogCheckValue, getLogCounterValue, PRAYER_ORDER } from './storage';
import { MultiMonthReportData } from './multiMonthReport';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatSlashDate(dateStr: string | null, lang: Language): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return '';
  const [y, m, d] = parts;
  return formatDigits(`${Number(d)}/${Number(m)}/${y}`, lang);
}

function drawDottedLineWithText(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  text: string,
  font: string,
  align: 'left' | 'center' = 'left'
) {
  ctx.save();
  if (text) {
    ctx.font = font;
    ctx.fillStyle = '#111111';
    ctx.textAlign = align;
    const tx = align === 'center' ? x + w / 2 : x + 6;
    ctx.fillText(text, tx, y - 5, w - 10);
  }
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}

function drawVerticalText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  topY: number,
  height: number,
  maxLineWidth: number,
  font: string,
  color = '#111111'
) {
  ctx.save();
  ctx.translate(cx, topY + height - 8);
  ctx.rotate(-Math.PI / 2);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const availableLen = height - 16;
  ctx.fillText(text, 0, 0, Math.min(availableLen, maxLineWidth > 0 ? availableLen : availableLen));
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest;
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

interface PdfColDef {
  id: string;
  kind: 'prayer_jamaat' | 'prayer_alone' | 'prayer_qaza' | 'counter' | 'checkbox';
  categoryId: string;
  field?: TrackerFieldConfig;
  headerLabel: string;
  standalone: boolean;
}

interface PdfCategoryGroup {
  id: string;
  title: string;
  cols: PdfColDef[];
  standalone: boolean;
}

export async function exportMonthlyPdfReport(params: {
  monthKey: string;
  logs: Record<string, DailyLog>;
  schema: TrackerSchema;
  profile: UserProfile;
  iyanatDate?: string | null;
  peopleTargets?: TargetPerson[];
}): Promise<void> {
  const {
    monthKey,
    logs,
    schema,
    profile,
    iyanatDate = null,
    peopleTargets = [],
  } = params;
  const lang: Language = profile.language;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const W = 1240;
  const H = 1754;
  const fontFamily = `'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif`;

  const monthDays = getDaysInMonth(monthKey);
  const monthLabel = formatMonthYear(monthKey, lang);
  const [monthNamePart, yearPart] = monthLabel.split(' ');
  const monthName = monthNamePart || monthLabel;
  const yearStr = yearPart || formatDigits(monthKey.split('-')[0], lang);

  // Build dynamic column groups directly from the enabled Daily section schema
  const groups: PdfCategoryGroup[] = [];
  schema.categories
    .filter((c) => c.enabled)
    .forEach((cat) => {
      const enabledFields = cat.fields.filter((f) => f.enabled);
      if (enabledFields.length === 0) return;

      const isAllCheckboxes = enabledFields.every((f) => f.type === 'checkbox');
      if (isAllCheckboxes) {
        enabledFields.forEach((f) => {
          const col: PdfColDef = {
            id: `${cat.id}__${f.id}`,
            kind: 'checkbox',
            categoryId: cat.id,
            field: f,
            headerLabel: `${f.label} ✓`,
            standalone: true,
          };
          groups.push({
            id: col.id,
            title: col.headerLabel,
            cols: [col],
            standalone: true,
          });
        });
        return;
      }

      const cols: PdfColDef[] = [];
      enabledFields.forEach((f) => {
        if (f.type === 'prayers') {
          cols.push(
            {
              id: '__prayer_jamaat__',
              kind: 'prayer_jamaat',
              categoryId: cat.id,
              headerLabel: schema.prayerStatusLabels.jamaat,
              standalone: false,
            },
            {
              id: '__prayer_alone__',
              kind: 'prayer_alone',
              categoryId: cat.id,
              headerLabel: schema.prayerStatusLabels.alone,
              standalone: false,
            },
            {
              id: '__prayer_qaza__',
              kind: 'prayer_qaza',
              categoryId: cat.id,
              headerLabel: schema.prayerStatusLabels.qaza,
              standalone: false,
            }
          );
        } else if (f.type === 'counter') {
          cols.push({
            id: `${cat.id}__${f.id}`,
            kind: 'counter',
            categoryId: cat.id,
            field: f,
            headerLabel: f.unit ? `${f.label} (${f.unit})` : f.label,
            standalone: false,
          });
        } else if (f.type === 'checkbox') {
          cols.push({
            id: `${cat.id}__${f.id}`,
            kind: 'checkbox',
            categoryId: cat.id,
            field: f,
            headerLabel: `${f.label} ✓`,
            standalone: false,
          });
        }
      });

      if (cols.length > 0) {
        groups.push({
          id: cat.id,
          title: cat.title,
          cols,
          standalone: false,
        });
      }
    });

  const flatDataCols = groups.flatMap((g) => g.cols);

  const createCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    return { canvas, ctx };
  };

  // =========================================================================
  // PAGE 1: Classic Monthly Personal Report Register Grid (ব্যক্তিগত রিপোর্ট)
  // =========================================================================
  const { canvas: c1, ctx: ctx1 } = createCanvas();

  const ML = 46;
  const MR = 46;
  const tableW = W - ML - MR;

  // Title
  ctx1.fillStyle = '#111111';
  ctx1.font = `700 26px ${fontFamily}`;
  ctx1.textAlign = 'center';
  ctx1.fillText(
    lang === 'bn' ? 'প্রোডাক্টিভ মুসলিম' : 'Productive Muslim',
    W / 2,
    66
  );
  ctx1.textAlign = 'left';

  // Top metadata dotted lines
  ctx1.font = `500 17px ${fontFamily}`;
  ctx1.fillStyle = '#111111';
  ctx1.fillText(lang === 'bn' ? 'নাম:' : 'Name:', ML, 102);
  drawDottedLineWithText(
    ctx1,
    ML + 48,
    104,
    290,
    profile.name || '',
    `600 17px ${fontFamily}`,
    'left'
  );

  ctx1.fillText(lang === 'bn' ? 'শাখা:' : 'Branch:', ML + 530, 102);
  drawDottedLineWithText(
    ctx1,
    ML + 580,
    104,
    190,
    profile.branch?.trim() || '',
    `500 17px ${fontFamily}`,
    'left'
  );

  ctx1.fillText(lang === 'bn' ? 'মাস:' : 'Month:', ML, 140);
  drawDottedLineWithText(
    ctx1,
    ML + 46,
    142,
    145,
    monthName,
    `600 17px ${fontFamily}`,
    'center'
  );

  ctx1.fillText(lang === 'bn' ? 'সন:' : 'Year:', ML + 206, 140);
  drawDottedLineWithText(
    ctx1,
    ML + 244,
    142,
    110,
    yearStr,
    `600 17px ${fontFamily}`,
    'center'
  );

  // Classic top-right box (like screenshot)
  ctx1.strokeStyle = '#1A1A1A';
  ctx1.lineWidth = 1.4;
  ctx1.strokeRect(W - MR - 210, 114, 210, 30);

  // Table Geometry
  const tableTop = 158;
  const tier1H = 54;
  const tier2H = 154;
  const headerH = tier1H + tier2H; // 208
  const summaryH = 56;
  const tableBottomMax = 1630;
  const rowH = Math.floor((tableBottomMax - tableTop - headerH - summaryH) / monthDays.length);
  const tableH = headerH + rowH * monthDays.length + summaryH;

  const dateColW = 36;
  const remarksColW = Math.max(135, Math.min(185, 220 - flatDataCols.length * 2));
  const dataAreaW = tableW - dateColW - remarksColW;
  const colW = flatDataCols.length > 0 ? dataAreaW / flatDataCols.length : dataAreaW;

  // Compute X positions for every data column
  const colXs: number[] = [];
  flatDataCols.forEach((_, idx) => {
    colXs.push(ML + dateColW + idx * colW);
  });
  const remarksX = ML + dateColW + flatDataCols.length * colW;

  // Outer border
  ctx1.strokeStyle = '#1A1A1A';
  ctx1.lineWidth = 1.5;
  ctx1.strokeRect(ML, tableTop, tableW, tableH);

  // Horizontal grid lines for rows
  ctx1.lineWidth = 0.9;
  ctx1.strokeStyle = '#262626';

  // Line under full header
  ctx1.beginPath();
  ctx1.moveTo(ML, tableTop + headerH);
  ctx1.lineTo(ML + tableW, tableTop + headerH);
  ctx1.stroke();

  // Row lines
  for (let r = 1; r <= monthDays.length; r++) {
    const ry = tableTop + headerH + r * rowH;
    ctx1.lineWidth = r === monthDays.length ? 1.4 : 0.85;
    ctx1.beginPath();
    ctx1.moveTo(ML, ry);
    ctx1.lineTo(ML + tableW, ry);
    ctx1.stroke();
  }

  // Date col vertical divider
  ctx1.lineWidth = 1.2;
  ctx1.beginPath();
  ctx1.moveTo(ML + dateColW, tableTop);
  ctx1.lineTo(ML + dateColW, tableTop + tableH);
  ctx1.stroke();

  // Remarks col vertical divider
  ctx1.beginPath();
  ctx1.moveTo(remarksX, tableTop);
  ctx1.lineTo(remarksX, tableTop + tableH);
  ctx1.stroke();

  // Date & Remarks headers
  drawVerticalText(
    ctx1,
    lang === 'bn' ? 'তারিখ' : 'Date',
    ML + dateColW / 2,
    tableTop,
    headerH,
    headerH - 12,
    `600 15px ${fontFamily}`
  );

  ctx1.fillStyle = '#111111';
  ctx1.font = `600 16px ${fontFamily}`;
  ctx1.textAlign = 'center';
  ctx1.textBaseline = 'middle';
  ctx1.fillText(
    lang === 'bn' ? 'মন্তব্য' : 'Remarks',
    remarksX + remarksColW / 2,
    tableTop + headerH / 2
  );
  ctx1.textBaseline = 'alphabetic';
  ctx1.textAlign = 'left';

  // Category group headers & individual column vertical lines
  const subHeaderFontSize = colW < 30 ? 11.5 : colW < 38 ? 13 : 14;
  const catHeaderFontSize = 13.5;

  let curColIdx = 0;
  groups.forEach((grp) => {
    const grpStartX = colXs[curColIdx];
    const grpW = grp.cols.length * colW;

    // Right border of the whole group (from tableTop to bottom)
    ctx1.lineWidth = 1.2;
    ctx1.strokeStyle = '#1A1A1A';
    ctx1.beginPath();
    ctx1.moveTo(grpStartX + grpW, tableTop);
    ctx1.lineTo(grpStartX + grpW, tableTop + tableH);
    ctx1.stroke();

    if (grp.standalone) {
      // Full-height vertical header (used for Daily Tasks checkboxes)
      drawVerticalText(
        ctx1,
        grp.title,
        grpStartX + grpW / 2,
        tableTop,
        headerH,
        headerH - 12,
        `600 ${subHeaderFontSize}px ${fontFamily}`
      );
      curColIdx += 1;
      return;
    }

    // Tier 1 horizontal line separating category title from sub-columns
    ctx1.lineWidth = 0.9;
    ctx1.beginPath();
    ctx1.moveTo(grpStartX, tableTop + tier1H);
    ctx1.lineTo(grpStartX + grpW, tableTop + tier1H);
    ctx1.stroke();

    // Category title centered in Tier 1
    ctx1.font = `700 ${catHeaderFontSize}px ${fontFamily}`;
    ctx1.fillStyle = '#111111';
    ctx1.textAlign = 'center';
    const lines = wrapTextLines(ctx1, grp.title, grpW - 8, 2);
    if (lines.length === 1) {
      ctx1.fillText(lines[0], grpStartX + grpW / 2, tableTop + tier1H / 2 + 5, grpW - 6);
    } else {
      ctx1.fillText(lines[0], grpStartX + grpW / 2, tableTop + 21, grpW - 6);
      ctx1.fillText(lines[1], grpStartX + grpW / 2, tableTop + 40, grpW - 6);
    }
    ctx1.textAlign = 'left';

    // Sub-column vertical dividers & rotated labels
    grp.cols.forEach((subCol, sIdx) => {
      const cx = colXs[curColIdx];
      if (sIdx > 0) {
        ctx1.lineWidth = 0.85;
        ctx1.strokeStyle = '#262626';
        ctx1.beginPath();
        ctx1.moveTo(cx, tableTop + tier1H);
        ctx1.lineTo(cx, tableTop + tableH);
        ctx1.stroke();
      }
      drawVerticalText(
        ctx1,
        subCol.headerLabel,
        cx + colW / 2,
        tableTop + tier1H,
        tier2H,
        tier2H - 12,
        `500 ${subHeaderFontSize}px ${fontFamily}`
      );
      curColIdx += 1;
    });
  });

  // Track monthly totals & active days
  const colTotals: Record<string, number> = {};
  const colActiveDays: Record<string, number> = {};
  const firstColSeenForCategory = new Set<string>();
  const categoryActiveDays: Record<string, number> = {};
  let loggedDaysCount = 0;
  let totalPrayersOffered = 0;

  // Populate Day Rows (1..monthDays.length)
  const cellFontSize = colW < 30 ? 12.5 : 14;

  monthDays.forEach((dateStr, rowIdx) => {
    const ry = tableTop + headerH + rowIdx * rowH;
    const textY = ry + rowH / 2 + 5;
    const dayNum = Number(dateStr.split('-')[2]);

    // Day number
    ctx1.fillStyle = '#111111';
    ctx1.font = `500 13.5px ${fontFamily}`;
    ctx1.textAlign = 'center';
    ctx1.fillText(formatDigits(dayNum, lang), ML + dateColW / 2, textY);

    const log = logs[dateStr];
    if (!log) {
      ctx1.textAlign = 'left';
      return;
    }

    loggedDaysCount += 1;

    // Count prayers offered for daily avg
    PRAYER_ORDER.forEach((p) => {
      if (log.prayers[p] !== 'none') totalPrayersOffered += 1;
    });

    // Category active days
    schema.categories
      .filter((c) => c.enabled)
      .forEach((cat) => {
        const active = cat.fields
          .filter((f) => f.enabled)
          .some((f) => {
            if (f.type === 'counter') return getLogCounterValue(log, f.id) > 0;
            if (f.type === 'checkbox') return getLogCheckValue(log, f.id);
            return false;
          });
        if (active) {
          categoryActiveDays[cat.id] = (categoryActiveDays[cat.id] || 0) + 1;
        }
      });

    // Fill each data cell
    ctx1.font = `500 ${cellFontSize}px ${fontFamily}`;
    flatDataCols.forEach((col, cIdx) => {
      const cx = colXs[cIdx] + colW / 2;
      let displayVal = '';
      let numericAdd = 0;

      if (col.kind === 'prayer_jamaat') {
        const cnt = PRAYER_ORDER.filter((p) => log.prayers[p] === 'jamaat').length;
        numericAdd = cnt;
        displayVal = formatDigits(cnt, lang);
      } else if (col.kind === 'prayer_alone') {
        const cnt = PRAYER_ORDER.filter((p) => log.prayers[p] === 'alone').length;
        numericAdd = cnt;
        displayVal = formatDigits(cnt, lang);
      } else if (col.kind === 'prayer_qaza') {
        const cnt = PRAYER_ORDER.filter((p) => log.prayers[p] === 'qaza').length;
        numericAdd = cnt;
        displayVal = formatDigits(cnt, lang);
      } else if (col.kind === 'counter' && col.field) {
        const val = getLogCounterValue(log, col.field.id);
        numericAdd = val;
        displayVal = formatDigits(val, lang);
        if (val > 0) {
          colActiveDays[col.id] = (colActiveDays[col.id] || 0) + 1;
        }
      } else if (col.kind === 'checkbox' && col.field) {
        const checked = getLogCheckValue(log, col.field.id);
        if (checked) {
          numericAdd = 1;
          displayVal = '✓';
          colActiveDays[col.id] = (colActiveDays[col.id] || 0) + 1;
        }
      }

      colTotals[col.id] = (colTotals[col.id] || 0) + numericAdd;

      if (displayVal) {
        ctx1.fillStyle = '#111111';
        ctx1.textAlign = 'center';
        ctx1.fillText(displayVal, cx, textY, colW - 4);
      }
    });

    // Remarks cell
    if (log.note && log.note.trim()) {
      ctx1.fillStyle = '#222222';
      ctx1.font = `400 12px ${fontFamily}`;
      ctx1.textAlign = 'left';
      ctx1.fillText(log.note.trim(), remarksX + 6, textY, remarksColW - 12);
    }

    ctx1.textAlign = 'left';
  });

  // Summary Row ("মোট")
  const sumY = tableTop + headerH + monthDays.length * rowH;
  ctx1.fillStyle = '#111111';
  ctx1.font = `700 13.5px ${fontFamily}`;
  ctx1.textAlign = 'center';
  ctx1.fillText(lang === 'bn' ? 'মোট' : 'Total', ML + dateColW / 2, sumY + summaryH / 2 + 5);

  flatDataCols.forEach((col, cIdx) => {
    const cx = colXs[cIdx] + colW / 2;
    const total = colTotals[col.id] || 0;
    const isFirstOfCat = !firstColSeenForCategory.has(col.categoryId);
    if (isFirstOfCat) firstColSeenForCategory.add(col.categoryId);

    if (col.kind === 'prayer_jamaat') {
      const avg =
        loggedDaysCount > 0 ? (totalPrayersOffered / loggedDaysCount).toFixed(1) : '0.0';
      ctx1.font = `700 13px ${fontFamily}`;
      ctx1.fillText(formatDigits(total, lang), cx, sumY + 21, colW - 4);
      ctx1.font = `600 10.5px ${fontFamily}`;
      ctx1.fillText(
        lang === 'bn' ? `গড় ${formatDigits(avg, lang)}` : `Avg ${avg}`,
        cx,
        sumY + 41,
        colW - 4
      );
    } else if (col.kind === 'checkbox') {
      ctx1.font = `700 13px ${fontFamily}`;
      ctx1.fillText(formatDigits(total, lang), cx, sumY + 21, colW - 4);
      ctx1.font = `500 10.5px ${fontFamily}`;
      ctx1.fillText(lang === 'bn' ? 'দিন' : 'days', cx, sumY + 41, colW - 4);
    } else if (
      col.kind === 'counter' &&
      isFirstOfCat &&
      (col.categoryId === 'quran' || col.categoryId === 'hadith')
    ) {
      const activeD = categoryActiveDays[col.categoryId] || 0;
      ctx1.font = `700 13px ${fontFamily}`;
      ctx1.fillText(formatDigits(total, lang), cx, sumY + 21, colW - 4);
      ctx1.font = `500 10.5px ${fontFamily}`;
      ctx1.fillText(
        `${formatDigits(activeD, lang)} ${lang === 'bn' ? 'দিন' : 'd'}`,
        cx,
        sumY + 41,
        colW - 4
      );
    } else {
      ctx1.font = `700 13.5px ${fontFamily}`;
      ctx1.fillText(formatDigits(total, lang), cx, sumY + summaryH / 2 + 5, colW - 4);
    }
  });

  // Remarks summary cell ("রিপোর্ট লেখা: X দিন")
  ctx1.font = `600 13.5px ${fontFamily}`;
  ctx1.fillText(
    lang === 'bn'
      ? `রিপোর্ট লেখা: ${formatDigits(loggedDaysCount, lang)} দিন`
      : `Logged: ${loggedDaysCount} days`,
    remarksX + remarksColW / 2,
    sumY + summaryH / 2 + 5,
    remarksColW - 10
  );
  ctx1.textAlign = 'left';

  // Footer Iyanat Line matching screenshot
  const footY = tableTop + tableH + 38;
  ctx1.fillStyle = '#111111';
  ctx1.font = `600 16px ${fontFamily}`;
  let fx = ML;

  const iyanatLabel = lang === 'bn' ? 'মাসিক ইয়ানত আদায়' : 'Monthly Iyanat';
  ctx1.fillText(iyanatLabel, fx, footY);
  fx += ctx1.measureText(iyanatLabel).width + 12;

  drawDottedLineWithText(
    ctx1,
    fx,
    footY + 2,
    180,
    iyanatDate ? (lang === 'bn' ? '✓ আদায় হয়েছে' : '✓ Paid') : '',
    `600 15.5px ${fontFamily}`,
    'center'
  );
  fx += 196;

  const dateLbl = lang === 'bn' ? 'তারিখ' : 'Date';
  ctx1.fillText(dateLbl, fx, footY);
  fx += ctx1.measureText(dateLbl).width + 10;
  drawDottedLineWithText(
    ctx1,
    fx,
    footY + 2,
    160,
    formatSlashDate(iyanatDate, lang),
    `600 15.5px ${fontFamily}`,
    'center'
  );
  fx += 176;

  const monthLbl = lang === 'bn' ? 'মাস' : 'Month';
  ctx1.fillText(monthLbl, fx, footY);
  fx += ctx1.measureText(monthLbl).width + 10;
  drawDottedLineWithText(
    ctx1,
    fx,
    footY + 2,
    145,
    monthName,
    `600 15.5px ${fontFamily}`,
    'center'
  );
  fx += 160;

  const yearLbl = lang === 'bn' ? 'সন' : 'Year';
  ctx1.fillText(yearLbl, fx, footY);
  fx += ctx1.measureText(yearLbl).width + 10;
  drawDottedLineWithText(
    ctx1,
    fx,
    footY + 2,
    115,
    yearStr,
    `600 15.5px ${fontFamily}`,
    'center'
  );

  // =========================================================================
  // PAGE 2: Notes, Target Tables & Remarks Box (প্রয়োজনীয় নোট)
  // =========================================================================
  const { canvas: c2, ctx: ctx2 } = createCanvas();
  const P2M = 64;
  const p2W = W - P2M * 2;

  ctx2.fillStyle = '#111111';
  ctx2.font = `700 26px ${fontFamily}`;
  ctx2.textAlign = 'center';
  ctx2.fillText(
    lang === 'bn' ? 'প্রয়োজনীয় নোট' : 'Notes & Targets',
    W / 2,
    84
  );
  ctx2.textAlign = 'left';

  const col1W = Math.round(p2W * 0.54);
  const col2W = Math.round(p2W * 0.23);
  const col3W = p2W - col1W - col2W;

  let curY2 = 124;
  const headH2 = 42;

  // Main column headers (নাম | টার্গেটভুক্তকরণের তারিখ | যোগাযোগের তারিখ)
  ctx2.strokeStyle = '#1A1A1A';
  ctx2.lineWidth = 1.4;
  ctx2.strokeRect(P2M, curY2, p2W, headH2);
  ctx2.beginPath();
  ctx2.moveTo(P2M + col1W, curY2);
  ctx2.lineTo(P2M + col1W, curY2 + headH2);
  ctx2.moveTo(P2M + col1W + col2W, curY2);
  ctx2.lineTo(P2M + col1W + col2W, curY2 + headH2);
  ctx2.stroke();

  ctx2.fillStyle = '#111111';
  ctx2.font = `700 17px ${fontFamily}`;
  ctx2.textAlign = 'center';
  ctx2.fillText(lang === 'bn' ? 'নাম' : 'Name', P2M + col1W / 2, curY2 + 27);
  ctx2.fillText(
    lang === 'bn' ? 'টার্গেটভুক্তকরণের তারিখ' : 'Added Date',
    P2M + col1W + col2W / 2,
    curY2 + 27
  );
  ctx2.fillText(
    lang === 'bn' ? 'যোগাযোগের তারিখ' : 'Contact Date',
    P2M + col1W + col2W + col3W / 2,
    curY2 + 27
  );
  ctx2.textAlign = 'left';

  curY2 += headH2;

  const drawTargetSectionTable = (
    sectionTitle: string,
    items: TargetPerson[],
    minRows: number
  ) => {
    curY2 += 32;
    ctx2.fillStyle = '#111111';
    ctx2.font = `700 18px ${fontFamily}`;
    ctx2.fillText(sectionTitle, P2M, curY2);
    curY2 += 12;

    const rowCount = Math.max(minRows, items.length);
    const rH = 44;
    const totalTableH = rowCount * rH;

    ctx2.strokeStyle = '#1A1A1A';
    ctx2.lineWidth = 1.4;
    ctx2.strokeRect(P2M, curY2, p2W, totalTableH);

    // Column dividers
    ctx2.beginPath();
    ctx2.moveTo(P2M + col1W, curY2);
    ctx2.lineTo(P2M + col1W, curY2 + totalTableH);
    ctx2.moveTo(P2M + col1W + col2W, curY2);
    ctx2.lineTo(P2M + col1W + col2W, curY2 + totalTableH);
    ctx2.stroke();

    for (let i = 0; i < rowCount; i++) {
      const ry = curY2 + i * rH;
      if (i > 0) {
        ctx2.lineWidth = 1;
        ctx2.beginPath();
        ctx2.moveTo(P2M, ry);
        ctx2.lineTo(P2M + p2W, ry);
        ctx2.stroke();
      }

      const person = items[i];
      const numPrefix =
        lang === 'bn' ? `${formatDigits(i + 1, lang)}।` : `${i + 1}.`;
      const personTag = person?.tag?.trim();
      const displayName = person
        ? `${numPrefix} ${person.name}${personTag ? ` (${personTag})` : ''}`
        : numPrefix;

      ctx2.fillStyle = '#111111';
      ctx2.font = `500 17px ${fontFamily}`;
      ctx2.textAlign = 'left';
      ctx2.fillText(displayName, P2M + 14, ry + 28, col1W - 24);

      if (person) {
        ctx2.textAlign = 'center';
        if (person.addedDate) {
          ctx2.fillText(
            formatSlashDate(person.addedDate, lang),
            P2M + col1W + col2W / 2,
            ry + 28
          );
        }
        if (person.contactDate) {
          ctx2.fillText(
            formatSlashDate(person.contactDate, lang),
            P2M + col1W + col2W + col3W / 2,
            ry + 28
          );
        }
        ctx2.textAlign = 'left';
      }
    }

    curY2 += totalTableH;
  };

  const isWorkerPerson = (p: TargetPerson) => {
    const tagLower = (p.tag || '').trim().toLowerCase();
    if (tagLower) {
      return tagLower.includes('কর্মী') || tagLower.includes('worker');
    }
    return p.category === 'worker';
  };

  const workerList = peopleTargets.filter(isWorkerPerson);
  const dawahList = peopleTargets.filter((p) => !isWorkerPerson(p));

  drawTargetSectionTable(
    lang === 'bn' ? 'দাওয়াতি টার্গেট' : 'Dawati Targets',
    dawahList,
    6
  );
  drawTargetSectionTable(
    lang === 'bn' ? 'কর্মী টার্গেট' : 'Worker Targets',
    workerList,
    5
  );

  // Signature & Responsibility Remarks Box
  const sigY = Math.max(curY2 + 76, 1020);
  const sigX = W - P2M - 300;
  ctx2.fillStyle = '#111111';
  ctx2.font = `600 17px ${fontFamily}`;
  ctx2.fillText(lang === 'bn' ? 'স্বাক্ষর' : 'Signature', sigX, sigY);
  drawDottedLineWithText(ctx2, sigX + 66, sigY + 2, 234, '', `500 16px ${fontFamily}`);

  ctx2.fillText(lang === 'bn' ? 'তারিখ' : 'Date', sigX, sigY + 46);
  drawDottedLineWithText(ctx2, sigX + 66, sigY + 48, 234, '', `500 16px ${fontFamily}`);

  const remarksTitleY = sigY + 46;
  ctx2.fillText(
    lang === 'bn' ? 'দায়িত্বশীলের মন্তব্য :' : "Supervisor's Remarks :",
    P2M,
    remarksTitleY
  );

  const boxY = remarksTitleY + 22;
  const boxH = Math.min(320, H - boxY - 90);
  ctx2.strokeStyle = '#1A1A1A';
  ctx2.lineWidth = 1.5;
  ctx2.strokeRect(P2M, boxY, p2W, boxH);

  // Subtle generated footer timestamp
  ctx2.textAlign = 'right';
  ctx2.fillStyle = '#5F6D65';
  ctx2.font = `400 13px ${fontFamily}`;
  const todayLabel = formatShortDate(getTodayStr(), lang);
  ctx2.fillText(
    lang === 'bn'
      ? `প্রোডাক্টিভ মুসলিম অ্যাপ থেকে তৈরি · ${todayLabel}`
      : `Generated by Productive Muslim · ${todayLabel}`,
    W - P2M,
    boxY + boxH + 26
  );
  ctx2.textAlign = 'left';

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pdf.addImage(c1.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH);
  pdf.addPage();
  pdf.addImage(c2.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH);

  pdf.save(`Productive_Muslim_${monthKey}.pdf`);
}

export interface PlanningPdfCategorySection {
  title: string;
  items: {
    label: string;
    achieved: number;
    target: number;
    unit: string;
    pct: number;
  }[];
}

export async function exportPlanningPdfReport(params: {
  monthKey: string;
  asOfLabel: string;
  sections: PlanningPdfCategorySection[];
  profile: UserProfile;
}): Promise<void> {
  const { monthKey, asOfLabel, sections, profile } = params;
  const lang: Language = profile.language;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const W = 1240;
  const H = 1754;
  const fontFamily = `'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif`;
  const monthLabel = formatMonthYear(monthKey, lang);

  const createCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    return { canvas, ctx };
  };

  const pages: HTMLCanvasElement[] = [];
  let current = createCanvas();
  pages.push(current.canvas);
  let ctx = current.ctx;

  // Header Banner
  ctx.fillStyle = '#136B3D';
  ctx.fillRect(0, 0, W, 165);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 36px ${fontFamily}`;
  ctx.fillText(
    lang === 'bn' ? 'মাসিক পরিকল্পনা ও বাস্তবায়ন প্রতিবেদন' : 'Monthly Planning & Progress Report',
    64,
    72
  );

  ctx.fillStyle = '#D7E8D8';
  ctx.font = `500 22px ${fontFamily}`;
  ctx.fillText(
    lang === 'bn'
      ? `নাম: ${profile.name || 'ব্যবহারকারী'}   |   মাস: ${monthLabel}`
      : `Name: ${profile.name || 'User'}   |   Month: ${monthLabel}`,
    64,
    122
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A7F3C4';
  ctx.font = `600 18px ${fontFamily}`;
  ctx.fillText(asOfLabel, W - 64, 122);
  ctx.textAlign = 'left';

  let curY = 205;

  const ensureSpace = (neededH: number) => {
    if (curY + neededH <= H - 70) return;
    current = createCanvas();
    pages.push(current.canvas);
    ctx = current.ctx;
    ctx.fillStyle = '#136B3D';
    ctx.font = `700 22px ${fontFamily}`;
    ctx.fillText(
      lang === 'bn' ? `মাসিক পরিকল্পনা — ${monthLabel}` : `Monthly Planning — ${monthLabel}`,
      64,
      70
    );
    curY = 105;
  };

  sections.forEach((sec) => {
    const cardH = 58 + sec.items.length * 64 + 16;
    ensureSpace(cardH);

    ctx.fillStyle = '#FAFCFA';
    drawRoundedRect(ctx, 64, curY, W - 128, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = '#DCE6DF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#136B3D';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(sec.title, 90, curY + 42);

    let rowY = curY + 74;
    sec.items.forEach((item) => {
      ctx.fillStyle = '#1D2822';
      ctx.font = `600 18px ${fontFamily}`;
      ctx.fillText(item.label, 90, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1A241E';
      ctx.font = `700 18px ${fontFamily}`;
      const unitTxt = item.unit ? ` ${item.unit}` : '';
      ctx.fillText(
        `${formatDigits(item.achieved, lang)} / ${formatDigits(item.target, lang)}${unitTxt}`,
        W - 90,
        rowY
      );
      ctx.textAlign = 'left';

      // Progress Bar
      const barW = W - 260;
      ctx.fillStyle = '#E3E8E4';
      drawRoundedRect(ctx, 90, rowY + 14, barW, 12, 6);
      ctx.fill();

      const clamped = Math.max(0, Math.min(100, item.pct));
      const barColor =
        item.pct >= 100 ? '#136B3D' : item.pct >= 50 ? '#D97706' : '#B91C1C';
      if (clamped > 0) {
        ctx.fillStyle = barColor;
        drawRoundedRect(ctx, 90, rowY + 14, Math.max(12, (barW * clamped) / 100), 12, 6);
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = barColor;
      ctx.font = `700 16px ${fontFamily}`;
      ctx.fillText(`${formatDigits(item.pct, lang)}%`, W - 90, rowY + 25);
      ctx.textAlign = 'left';

      rowY += 64;
    });

    curY += cardH + 22;
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pages.forEach((canvasEl, idx) => {
    if (idx > 0) pdf.addPage();
    pdf.addImage(canvasEl.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH);
  });

  pdf.save(`Monthly_Plan_${monthKey}.pdf`);
}

export async function exportMultiMonthPdfReport(params: {
  report: MultiMonthReportData;
  profile: UserProfile;
  iyanatDates?: Record<string, string>;
}): Promise<void> {
  const { report, profile, iyanatDates = {} } = params;
  const lang: Language = profile.language;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const W = 1754;
  const H = 1240;
  const fontFamily = `'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif`;

  const monthKeys = report.monthKeys;
  const firstMk = monthKeys[0] || '';
  const lastMk = monthKeys[monthKeys.length - 1] || '';

  const getSplit = (mk: string) => {
    const parts = formatMonthYear(mk, lang).split(' ');
    return {
      month: parts[0] || mk,
      year: parts[1] || formatDigits(mk.slice(0, 4), lang),
    };
  };

  let dateRangeTitle = '';
  if (monthKeys.length === 1 && firstMk) {
    dateRangeTitle = formatMonthYear(firstMk, lang);
  } else if (firstMk && lastMk) {
    const f = getSplit(firstMk);
    const l = getSplit(lastMk);
    dateRangeTitle =
      firstMk.slice(0, 4) === lastMk.slice(0, 4)
        ? `${f.month} – ${l.month} ${l.year}`
        : `${f.month} ${f.year} – ${l.month} ${l.year}`;
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const M = 68;
  const contentW = W - M * 2;

  // Top Title ("প্রোডাক্টিভ মুসলিম") & Range Subtitle
  ctx.fillStyle = '#111111';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    lang === 'bn' ? 'প্রোডাক্টিভ মুসলিম' : 'Productive Muslim',
    W / 2,
    48
  );

  ctx.fillStyle = '#333333';
  ctx.font = `500 16px ${fontFamily}`;
  ctx.fillText(dateRangeTitle, W / 2, 76);
  ctx.textAlign = 'left';

  // Metadata dotted/solid lines row: নাম | শাখা | থানা
  const metaY = 114;
  ctx.fillStyle = '#111111';
  ctx.font = `600 16px ${fontFamily}`;

  const nameLbl = lang === 'bn' ? 'নাম:' : 'Name:';
  ctx.fillText(nameLbl, M, metaY);
  const nameLblW = ctx.measureText(nameLbl).width + 8;
  drawDottedLineWithText(
    ctx,
    M + nameLblW,
    metaY + 2,
    250,
    profile.name?.trim() || '',
    `600 16px ${fontFamily}`,
    'left'
  );

  const branchX = M + 520;
  const branchLbl = lang === 'bn' ? 'শাখা:' : 'Branch:';
  ctx.fillText(branchLbl, branchX, metaY);
  const branchLblW = ctx.measureText(branchLbl).width + 8;
  drawDottedLineWithText(
    ctx,
    branchX + branchLblW,
    metaY + 2,
    180,
    profile.branch?.trim() || '',
    `600 16px ${fontFamily}`,
    'left'
  );

  const thanaX = M + 1040;
  const thanaLbl = lang === 'bn' ? 'থানা:' : 'Thana:';
  ctx.fillText(thanaLbl, thanaX, metaY);
  const thanaLblW = ctx.measureText(thanaLbl).width + 8;
  drawDottedLineWithText(
    ctx,
    thanaX + thanaLblW,
    metaY + 2,
    180,
    profile.thana?.trim() || '',
    `600 16px ${fontFamily}`,
    'left'
  );

  // Build printable rows list (grouped categories vs standalone full-width rows + 2 footer rows)
  type RenderRow =
    | {
        kind: 'metric';
        metric: MultiMonthReportData['flatRows'][number];
        groupedCatTitle: string | null;
        isFirstInGroup: boolean;
        groupSize: number;
      }
    | { kind: 'logged_days' }
    | { kind: 'iyanat' };

  const renderRows: RenderRow[] = [];
  report.sections.forEach((sec) => {
    const isAllCheckboxes = sec.rows.every((r) => r.kind === 'checkbox');
    const useGrouped = sec.rows.length > 1 && !isAllCheckboxes;
    sec.rows.forEach((row, idx) => {
      renderRows.push({
        kind: 'metric',
        metric: row,
        groupedCatTitle: useGrouped ? sec.title : null,
        isFirstInGroup: useGrouped && idx === 0,
        groupSize: useGrouped ? sec.rows.length : 1,
      });
    });
  });
  renderRows.push({ kind: 'logged_days' });
  renderRows.push({ kind: 'iyanat' });

  // Total prayers across jamaat + alone + qaza for average calculation
  const prayerTotalAcrossStatuses = report.flatRows
    .filter(
      (r) =>
        r.kind === 'prayer_jamaat' ||
        r.kind === 'prayer_alone' ||
        r.kind === 'prayer_qaza'
    )
    .reduce((sum, r) => sum + r.grandTotal, 0);

  // Table Geometry
  const tableTop = 136;
  const tier1H = 30;
  const tier2H = 34;
  const headerH = tier1H + tier2H; // 64
  const subjectColW = 360;
  const catSubColW = 148;
  const fieldSubColW = subjectColW - catSubColW;
  const totalColW = 136;
  const monthAreaW = contentW - subjectColW - totalColW;
  const monthColW = monthAreaW / Math.max(1, monthKeys.length);
  const maxBodyH = H - tableTop - headerH - 118;
  const rowH = Math.min(
    40,
    Math.max(24, Math.floor(maxBodyH / Math.max(1, renderRows.length)))
  );
  const tableH = headerH + rowH * renderRows.length;
  const totalX = M + subjectColW + monthKeys.length * monthColW;

  // Subtle background tints matching classic register screenshot
  ctx.fillStyle = '#F4F6F4';
  ctx.fillRect(M, tableTop, subjectColW, headerH);
  ctx.fillRect(M + subjectColW, tableTop, monthAreaW, tier1H);
  ctx.fillRect(totalX, tableTop, totalColW, tableH);

  // Outer table border
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(M, tableTop, contentW, tableH);

  // Header horizontal bottom line
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(M, tableTop + headerH);
  ctx.lineTo(M + contentW, tableTop + headerH);
  ctx.stroke();

  // Tier 1 / Tier 2 horizontal line (only across month columns)
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(M + subjectColW, tableTop + tier1H);
  ctx.lineTo(totalX, tableTop + tier1H);
  ctx.stroke();

  // Subject & Total vertical borders (full height)
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(M + subjectColW, tableTop);
  ctx.lineTo(M + subjectColW, tableTop + tableH);
  ctx.moveTo(totalX, tableTop);
  ctx.lineTo(totalX, tableTop + tableH);
  ctx.stroke();

  // Year groups in Tier 1 + Month headers in Tier 2
  const yearGroups: { year: string; startIdx: number; count: number }[] = [];
  monthKeys.forEach((mk, idx) => {
    const yr = getSplit(mk).year;
    const last = yearGroups[yearGroups.length - 1];
    if (last && last.year === yr) {
      last.count += 1;
    } else {
      yearGroups.push({ year: yr, startIdx: idx, count: 1 });
    }
  });

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // "বিষয়" header
  ctx.fillStyle = '#111111';
  ctx.font = `700 17px ${fontFamily}`;
  ctx.fillText(
    lang === 'bn' ? 'বিষয়' : 'Subject',
    M + subjectColW / 2,
    tableTop + headerH / 2
  );

  // "মোট" header
  ctx.fillText(
    lang === 'bn' ? 'মোট' : 'Total',
    totalX + totalColW / 2,
    tableTop + headerH / 2
  );

  // Year labels (Tier 1) & dividers
  yearGroups.forEach((yg, ygIdx) => {
    const gx = M + subjectColW + yg.startIdx * monthColW;
    const gw = yg.count * monthColW;
    if (ygIdx > 0) {
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx, tableTop);
      ctx.lineTo(gx, tableTop + tier1H);
      ctx.stroke();
    }
    ctx.fillStyle = '#111111';
    ctx.font = `700 14.5px ${fontFamily}`;
    ctx.fillText(yg.year, gx + gw / 2, tableTop + tier1H / 2, gw - 8);
  });

  // Month names (Tier 2) & column vertical dividers
  const monthHeaderFont = monthKeys.length > 10 ? 12.5 : 14;
  monthKeys.forEach((mk, idx) => {
    const mx = M + subjectColW + idx * monthColW;
    if (idx > 0) {
      ctx.strokeStyle = '#2B2B2B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx, tableTop + tier1H);
      ctx.lineTo(mx, tableTop + tableH);
      ctx.stroke();
    }
    ctx.fillStyle = '#111111';
    ctx.font = `600 ${monthHeaderFont}px ${fontFamily}`;
    ctx.fillText(
      getSplit(mk).month,
      mx + monthColW / 2,
      tableTop + tier1H + tier2H / 2,
      monthColW - 6
    );
  });

  // Vertical month gridlines through body
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 0.9;
  for (let i = 1; i < monthKeys.length; i++) {
    const mx = M + subjectColW + i * monthColW;
    ctx.beginPath();
    ctx.moveTo(mx, tableTop + headerH);
    ctx.lineTo(mx, tableTop + tableH);
    ctx.stroke();
  }

  // Render Body Rows
  const bodyFont = rowH <= 28 ? 12.5 : 13.5;
  const subCatFont = rowH <= 28 ? 12.5 : 13.5;

  renderRows.forEach((r, rIdx) => {
    const ry = tableTop + headerH + rIdx * rowH;
    const cy = ry + rowH / 2;

    if (rIdx > 0) {
      const isGroupBoundary =
        r.kind !== 'metric' || !r.groupedCatTitle || r.isFirstInGroup;
      ctx.strokeStyle = isGroupBoundary ? '#1A1A1A' : '#4A4A4A';
      ctx.lineWidth = isGroupBoundary ? 1.2 : 0.85;
      ctx.beginPath();
      if (r.kind === 'metric' && r.groupedCatTitle && !r.isFirstInGroup) {
        ctx.moveTo(M + catSubColW, ry);
      } else {
        ctx.moveTo(M, ry);
      }
      ctx.lineTo(M + contentW, ry);
      ctx.stroke();
    }

    if (r.kind === 'metric' && r.groupedCatTitle && r.isFirstInGroup) {
      const grpH = r.groupSize * rowH;
      // Vertical divider between merged category column and field sub-column
      ctx.strokeStyle = '#2B2B2B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(M + catSubColW, ry);
      ctx.lineTo(M + catSubColW, ry + grpH);
      ctx.stroke();

      ctx.fillStyle = '#111111';
      ctx.font = `700 ${subCatFont}px ${fontFamily}`;
      ctx.textAlign = 'left';
      const lines = wrapTextLines(ctx, r.groupedCatTitle, catSubColW - 14, 2);
      if (lines.length === 1) {
        ctx.fillText(lines[0], M + 10, ry + grpH / 2, catSubColW - 14);
      } else {
        ctx.fillText(lines[0], M + 10, ry + grpH / 2 - 9, catSubColW - 14);
        ctx.fillText(lines[1], M + 10, ry + grpH / 2 + 9, catSubColW - 14);
      }
    }

    // Subject label
    ctx.fillStyle = '#111111';
    ctx.textAlign = 'left';
    if (r.kind === 'metric') {
      if (r.groupedCatTitle) {
        ctx.font = `500 ${bodyFont}px ${fontFamily}`;
        ctx.fillText(
          r.metric.label,
          M + catSubColW + 10,
          cy,
          fieldSubColW - 16
        );
      } else {
        ctx.font = `700 ${bodyFont}px ${fontFamily}`;
        ctx.fillText(r.metric.label, M + 10, cy, subjectColW - 18);
      }
    } else if (r.kind === 'logged_days') {
      ctx.font = `700 ${bodyFont}px ${fontFamily}`;
      ctx.fillText(
        lang === 'bn' ? 'রিপোর্ট লেখা (দিন)' : 'Logged Days',
        M + 10,
        cy,
        subjectColW - 18
      );
    } else {
      ctx.font = `700 ${bodyFont}px ${fontFamily}`;
      ctx.fillText(
        lang === 'bn' ? 'মাসিক ইয়ানত আদায় (তারিখ)' : 'Monthly Iyanat (Date)',
        M + 10,
        cy,
        subjectColW - 18
      );
    }

    // Month Values + Total Cell
    ctx.textAlign = 'center';
    if (r.kind === 'metric') {
      const mRow = r.metric;
      monthKeys.forEach((mk, cIdx) => {
        const stats = mRow.perMonth[mk] || { total: 0, days: 0 };
        if (stats.total <= 0) return;
        const cx = M + subjectColW + cIdx * monthColW + monthColW / 2;
        ctx.fillStyle = '#111111';
        if (mRow.kind === 'study_primary' && rowH >= 32) {
          ctx.font = `600 11px ${fontFamily}`;
          ctx.fillText(
            `${formatDigits(stats.days, lang)} ${lang === 'bn' ? 'দিন' : 'd'}`,
            cx,
            cy - 7,
            monthColW - 6
          );
          ctx.font = `700 13px ${fontFamily}`;
          ctx.fillText(formatDigits(stats.total, lang), cx, cy + 8, monthColW - 6);
        } else {
          ctx.font = `600 ${bodyFont}px ${fontFamily}`;
          ctx.fillText(formatDigits(stats.total, lang), cx, cy, monthColW - 6);
        }
      });

      const tcx = totalX + totalColW / 2;
      ctx.fillStyle = '#111111';
      if (mRow.kind === 'study_primary') {
        ctx.font = `600 11.5px ${fontFamily}`;
        ctx.fillText(
          `${formatDigits(mRow.grandDays, lang)} ${lang === 'bn' ? 'দিন' : 'd'}`,
          tcx,
          cy - 7,
          totalColW - 10
        );
        ctx.font = `700 13px ${fontFamily}`;
        ctx.fillText(
          formatDigits(mRow.grandTotal, lang),
          tcx,
          cy + 8,
          totalColW - 10
        );
      } else if (mRow.kind === 'prayer_jamaat') {
        const avg =
          report.totalLoggedDays > 0
            ? (prayerTotalAcrossStatuses / report.totalLoggedDays).toFixed(1)
            : '0.0';
        ctx.font = `700 13px ${fontFamily}`;
        ctx.fillText(
          formatDigits(mRow.grandTotal, lang),
          tcx,
          cy - 7,
          totalColW - 10
        );
        ctx.font = `600 11px ${fontFamily}`;
        ctx.fillText(
          lang === 'bn' ? `গড় ${formatDigits(avg, lang)}` : `Avg ${avg}`,
          tcx,
          cy + 8,
          totalColW - 10
        );
      } else if (mRow.kind === 'checkbox') {
        ctx.font = `700 ${bodyFont}px ${fontFamily}`;
        ctx.fillText(
          `${formatDigits(mRow.grandTotal, lang)} ${lang === 'bn' ? 'দিন' : 'd'}`,
          tcx,
          cy,
          totalColW - 10
        );
      } else {
        ctx.font = `700 ${bodyFont}px ${fontFamily}`;
        ctx.fillText(formatDigits(mRow.grandTotal, lang), tcx, cy, totalColW - 10);
      }
    } else if (r.kind === 'logged_days') {
      monthKeys.forEach((mk, cIdx) => {
        const cnt = report.loggedDaysByMonth[mk] || 0;
        if (cnt <= 0) return;
        const cx = M + subjectColW + cIdx * monthColW + monthColW / 2;
        ctx.fillStyle = '#111111';
        ctx.font = `600 ${bodyFont}px ${fontFamily}`;
        ctx.fillText(formatDigits(cnt, lang), cx, cy, monthColW - 6);
      });
      ctx.fillStyle = '#111111';
      ctx.font = `700 ${bodyFont}px ${fontFamily}`;
      ctx.fillText(
        formatDigits(report.totalLoggedDays, lang),
        totalX + totalColW / 2,
        cy,
        totalColW - 10
      );
    } else {
      let paidCount = 0;
      monthKeys.forEach((mk, cIdx) => {
        const dStr = iyanatDates[mk];
        if (!dStr) return;
        paidCount += 1;
        const cx = M + subjectColW + cIdx * monthColW + monthColW / 2;
        ctx.fillStyle = '#111111';
        ctx.font = `600 12px ${fontFamily}`;
        ctx.fillText(formatSlashDate(dStr, lang), cx, cy, monthColW - 6);
      });
      ctx.fillStyle = '#111111';
      ctx.font = `700 ${bodyFont}px ${fontFamily}`;
      ctx.fillText(
        lang === 'bn'
          ? `${formatDigits(paidCount, lang)}/${formatDigits(monthKeys.length, lang)} মাস`
          : `${paidCount}/${monthKeys.length} mo`,
        totalX + totalColW / 2,
        cy,
        totalColW - 10
      );
    }
  });

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Signature Footer Row
  const sigY = Math.min(H - 60, tableTop + tableH + 62);
  ctx.fillStyle = '#111111';
  ctx.font = `600 16px ${fontFamily}`;

  const reporterSigLbl =
    lang === 'bn' ? 'রিপোর্টদাতার স্বাক্ষর' : "Reporter's Signature";
  ctx.fillText(reporterSigLbl, M, sigY);
  const rSigW = ctx.measureText(reporterSigLbl).width + 12;
  drawDottedLineWithText(ctx, M + rSigW, sigY + 2, 240, '', `500 16px ${fontFamily}`);

  const supSigLbl =
    lang === 'bn' ? 'দায়িত্বশীলের স্বাক্ষর' : "Supervisor's Signature";
  const supSigX = W - M - 410;
  ctx.fillText(supSigLbl, supSigX, sigY);
  const sSigW = ctx.measureText(supSigLbl).width + 12;
  drawDottedLineWithText(
    ctx,
    supSigX + sSigW,
    sigY + 2,
    240,
    '',
    `500 16px ${fontFamily}`
  );

  // Generated Timestamp Watermark using "প্রোডাক্টিভ মুসলিম"
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5F6D65';
  ctx.font = `400 12.5px ${fontFamily}`;
  ctx.fillText(
    lang === 'bn'
      ? `প্রোডাক্টিভ মুসলিম অ্যাপ থেকে তৈরি · ${formatShortDate(getTodayStr(), lang)}`
      : `Generated by Productive Muslim · ${formatShortDate(getTodayStr(), lang)}`,
    W - M,
    Math.min(H - 22, sigY + 34)
  );
  ctx.textAlign = 'left';

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH);

  const firstKey = monthKeys[0] || 'start';
  const lastKey = monthKeys[monthKeys.length - 1] || 'end';
  pdf.save(`Productive_Muslim_${firstKey}_to_${lastKey}.pdf`);
}
