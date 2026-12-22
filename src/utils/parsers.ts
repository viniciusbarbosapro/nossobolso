import {
  type ParsedStatementRow,
  type TransactionRecord,
  type TransactionType,
} from '../types/finance';
import { suggestCategoryFromText, toYearMonth } from './finance';

export function parseLocalizedAmount(raw: string): number {
  const cleaned = raw
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/[^\d,.\-+]/g, '');
  if (!cleaned) return 0;

  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      // Formato brasileiro: 1.234,56
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato americano: 1,234.56
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const decimals = cleaned.length - lastComma - 1;
    normalized = decimals <= 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
  } else if (lastDot > -1) {
    const decimals = cleaned.length - lastDot - 1;
    if (decimals === 3 && cleaned.split('.').length > 1) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseFlexibleDate(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM-DD ou YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) {
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    return Number.isNaN(dt.getTime()) ? null : dt.getTime();
  }

  // DD/MM/YYYY ou DD-MM-YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const dt = new Date(year, Number(m[2]) - 1, Number(m[1]), 12, 0, 0);
    return Number.isNaN(dt.getTime()) ? null : dt.getTime();
  }

  // OFX YYYYMMDD
  m = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (m) {
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    return Number.isNaN(dt.getTime()) ? null : dt.getTime();
  }

  return null;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function markDuplicates(
  rows: Omit<ParsedStatementRow, 'isDuplicate' | 'duplicateReason'>[],
  existing: TransactionRecord[]
): ParsedStatementRow[] {
  const seenInFile = new Set<string>();
  return rows.map((row) => {
    const dateKey = new Date(row.dateMillis).toISOString().slice(0, 10);
    const amountKey = row.amount.toFixed(2);
    const descNorm = normalizeText(row.description).slice(0, 24);
    const fileKey = `${dateKey}|${amountKey}|${row.type}|${descNorm}`;

    const matchedExisting = existing.find((tx) => {
      const txDate = new Date(tx.dateMillis).toISOString().slice(0, 10);
      const sameAmount = Math.abs(tx.amount - row.amount) < 0.01;
      const sameType = tx.type === row.type;
      const sameDate = txDate === dateKey;
      if (!sameAmount || !sameType || !sameDate) return false;
      const txDesc = normalizeText(tx.description).slice(0, 24);
      return txDesc === descNorm || txDesc.includes(descNorm.slice(0, 10)) || descNorm.includes(txDesc.slice(0, 10));
    });

    if (matchedExisting) {
      return {
        ...row,
        isDuplicate: true,
        duplicateReason: 'Já existe no extrato',
        selected: false,
      };
    }

    if (seenInFile.has(fileKey)) {
      return {
        ...row,
        isDuplicate: true,
        duplicateReason: 'Repetida neste arquivo',
        selected: false,
      };
    }

    seenInFile.add(fileKey);
    return {
      ...row,
      isDuplicate: false,
      selected: true,
    };
  });
}

export function parseCsvStatement(
  content: string,
  existing: TransactionRecord[] = []
): ParsedStatementRow[] {
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const first = lines[0];
  const semicolonCount = (first.match(/;/g) || []).length;
  const commaCount = (first.match(/,/g) || []).length;
  const tabCount = (first.match(/\t/g) || []).length;
  const delimiter = tabCount > semicolonCount && tabCount > commaCount ? '\t' : semicolonCount >= commaCount ? ';' : ',';

  const headerCells = splitCsvLine(first, delimiter).map((h) => normalizeText(h));
  const looksLikeHeader = headerCells.some((h) =>
    /(data|date|valor|amount|value|descricao|description|historico|estabelecimento|title|lancamento|memo)/.test(h)
  );

  let dateIdx = headerCells.findIndex((h) => /(data|date|dt)/.test(h));
  let descIdx = headerCells.findIndex((h) => /(descricao|description|historico|estabelecimento|title|lancamento|memo|nome)/.test(h));
  let amountIdx = headerCells.findIndex((h) => /(valor|amount|value|preco|total)/.test(h));
  const typeIdx = headerCells.findIndex((h) => /(tipo|type|natureza)/.test(h));

  if (!looksLikeHeader) {
    dateIdx = 0;
    descIdx = 1;
    amountIdx = 2;
  } else {
    if (dateIdx < 0) dateIdx = 0;
    if (amountIdx < 0) amountIdx = headerCells.length - 1;
    if (descIdx < 0) descIdx = dateIdx === 0 ? 1 : 0;
  }

  const startRow = looksLikeHeader ? 1 : 0;
  const parsed: Omit<ParsedStatementRow, 'isDuplicate' | 'duplicateReason'>[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    if (cols.length < 2) continue;

    const rawDate = cols[dateIdx] ?? '';
    const rawDesc = cols[descIdx] ?? cols.find((_, idx) => idx !== dateIdx && idx !== amountIdx) ?? '';
    const rawAmount = cols[amountIdx] ?? '';

    const dateMillis = parseFlexibleDate(rawDate);
    const numericAmount = parseLocalizedAmount(rawAmount);
    if (!dateMillis || numericAmount === 0 || !rawDesc.trim()) continue;

    let type: TransactionType = numericAmount < 0 ? 'EXPENSE' : 'INCOME';
    if (typeIdx >= 0 && cols[typeIdx]) {
      const tNorm = normalizeText(cols[typeIdx]);
      if (/(debit|deb|despesa|saida|compra|expense)/.test(tNorm)) type = 'EXPENSE';
      else if (/(credit|cred|receita|entrada|income)/.test(tNorm)) type = 'INCOME';
    } else if (looksLikeHeader && headerCells[amountIdx] && /(fatura|cartao)/.test(normalizeText(first))) {
      type = 'EXPENSE';
    }

    const description = rawDesc.trim().slice(0, 160);
    const amount = Math.abs(numericAmount);
    parsed.push({
      tempId: `csv_${i}_${Math.random().toString(36).slice(2, 8)}`,
      description,
      amount,
      type,
      dateMillis,
      yearMonth: toYearMonth(dateMillis),
      category: type === 'INCOME' ? (suggestCategoryFromText(description) === 'Outros' ? 'Salário' : suggestCategoryFromText(description)) : suggestCategoryFromText(description),
      scope: 'SHARED',
      selected: true,
    });
  }

  return markDuplicates(parsed, existing);
}

export function parseOfxStatement(
  content: string,
  existing: TransactionRecord[] = []
): ParsedStatementRow[] {
  const blocks = content.split(/<STMTTRN>/i).slice(1);
  const parsed: Omit<ParsedStatementRow, 'isDuplicate' | 'duplicateReason'>[] = [];

  const getTag = (block: string, tag: string): string => {
    const regex = new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i');
    const match = block.match(regex);
    return match ? match[1].trim() : '';
  };

  blocks.forEach((block, i) => {
    const rawDate = getTag(block, 'DTPOSTED');
    const rawAmount = getTag(block, 'TRNAMT');
    const rawType = getTag(block, 'TRNTYPE').toUpperCase();
    const memo = getTag(block, 'MEMO');
    const name = getTag(block, 'NAME');
    const description = (name || memo || 'Lançamento OFX').trim().slice(0, 160);

    const dateMillis = parseFlexibleDate(rawDate);
    const num = parseLocalizedAmount(rawAmount);
    if (!dateMillis || num === 0) return;

    const type: TransactionType =
      rawType === 'DEBIT' || num < 0 ? 'EXPENSE' : 'INCOME';

    parsed.push({
      tempId: `ofx_${i}_${Math.random().toString(36).slice(2, 8)}`,
      description,
      amount: Math.abs(num),
      type,
      dateMillis,
      yearMonth: toYearMonth(dateMillis),
      category:
        type === 'INCOME' && suggestCategoryFromText(description) === 'Outros'
          ? 'Salário'
          : suggestCategoryFromText(description),
      scope: 'SHARED',
      selected: true,
    });
  });

  return markDuplicates(parsed, existing);
}

export function parsePdfStatementText(
  text: string,
  existing: TransactionRecord[] = []
): ParsedStatementRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 6);

  const parsed: Omit<ParsedStatementRow, 'isDuplicate' | 'duplicateReason'>[] = [];
  const lineRegex = /(\d{2}[/-]\d{2}(?:[/-]\d{2,4})?)\s+(.+?)\s+([-+]?\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*,\d{2}|\d+\.\d{2})/i;
  const currentYear = new Date().getFullYear();

  lines.forEach((line, idx) => {
    const match = line.match(lineRegex);
    if (!match) return;
    let dateStr = match[1];
    if (/^\d{2}[/-]\d{2}$/.test(dateStr)) {
      dateStr = `${dateStr}/${currentYear}`;
    }
    const dateMillis = parseFlexibleDate(dateStr);
    const rawDesc = match[2].replace(/\s*[-–|]\s*$/, '').trim();
    const numericAmount = parseLocalizedAmount(match[3]);
    if (!dateMillis || numericAmount === 0 || rawDesc.length < 2) return;
    if (/(saldo|total anterior|limite|fatura anterior)/i.test(rawDesc)) return;

    const type: TransactionType =
      match[3].trim().startsWith('+') || /(pix recebido|salario|credito|deposito|ted recebida)/i.test(rawDesc)
        ? 'INCOME'
        : 'EXPENSE';

    const description = rawDesc.slice(0, 160);
    parsed.push({
      tempId: `pdf_${idx}_${Math.random().toString(36).slice(2, 8)}`,
      description,
      amount: Math.abs(numericAmount),
      type,
      dateMillis,
      yearMonth: toYearMonth(dateMillis),
      category:
        type === 'INCOME' && suggestCategoryFromText(description) === 'Outros'
          ? 'Salário'
          : suggestCategoryFromText(description),
      scope: 'SHARED',
      selected: true,
    });
  });

  return markDuplicates(parsed, existing);
}

export async function extractTextFromPdfFile(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const pageTexts: string[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const linesByY = new Map<number, { x: number; str: string }[]>();

    for (const item of content.items) {
      if ('str' in item && item.str.trim()) {
        const y = Math.round((item.transform[5] as number) / 4) * 4;
        const x = item.transform[4] as number;
        const list = linesByY.get(y) ?? [];
        list.push({ x, str: item.str });
        linesByY.set(y, list);
      }
    }

    const sortedYs = Array.from(linesByY.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const line = (linesByY.get(y) ?? [])
        .sort((a, b) => a.x - b.x)
        .map((c) => c.str)
        .join(' ');
      pageTexts.push(line);
    }
  }

  return pageTexts.join('\n');
}
