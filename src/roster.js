// Reads the store's roster workbook (.xlsx) in the browser. Loaded on demand.
// Every tab with a row of dates 1..28+ and names beneath it is a month; tabs
// may start on different rows, so nothing here relies on fixed cells.
import { unzipSync, strFromU8 } from "fflate";

const all = (node, tag) => [...node.getElementsByTagNameNS("*", tag)];

// "AB12" -> [column 27, row 12]
function cellRef(ref) {
  const [, letters, row] = /^([A-Z]+)(\d+)$/.exec(ref);
  return [[...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, Number(row)];
}

function openWorkbook(bytes) {
  const files = unzipSync(bytes, { filter: f => /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(f.name) });
  const xml = path => {
    if (!files[path]) return null;
    return new DOMParser().parseFromString(strFromU8(files[path]), "application/xml");
  };
  const book = xml("xl/workbook.xml");
  if (!book) throw new Error("not a workbook");
  const text = node => all(node, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join("");
  const strings = files["xl/sharedStrings.xml"] ? all(xml("xl/sharedStrings.xml"), "si").map(text) : [];
  const targets = new Map(all(xml("xl/_rels/workbook.xml.rels"), "Relationship").map(r => [r.getAttribute("Id"), r.getAttribute("Target").replace(/^\/?(xl\/)?/, "xl/")]));
  const relId = s => s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || s.getAttribute("r:id");
  const from1904 = ["1", "true"].includes(all(book, "workbookPr")[0]?.getAttribute("date1904"));
  const sheets = all(book, "sheet").map(s => ({
    name: s.getAttribute("name"),
    // Row number -> (column -> text or number)
    rows() {
      const doc = xml(targets.get(relId(s)));
      const out = new Map();
      if (!doc) return out;
      all(doc, "c").forEach(c => {
        const ref = c.getAttribute("r"), type = c.getAttribute("t");
        if (!ref || type === "e") return;
        const raw = [...c.children].find(x => x.localName === "v")?.textContent;
        const value = type === "inlineStr" ? text(c) : raw == null ? null : type === "s" ? strings[Number(raw)] : type === "str" ? raw : Number(raw);
        if (value == null || value === "") return;
        const [col, row] = cellRef(ref);
        if (!out.has(row)) out.set(row, new Map());
        out.get(row).set(col, value);
      });
      return out;
    },
  }));
  // Excel keeps a date as a day count; anything outside 2020-2100 isn't one.
  const toDate = v => {
    if (typeof v !== "number" || !Number.isInteger(v)) return null;
    const serial = v + (from1904 ? 1462 : 0);
    if (serial < 43831 || serial > 73051) return null;
    return new Date(Date.UTC(1899, 11, 30 + serial)).toISOString().slice(0, 10);
  };
  return { sheets, toDate };
}

function readMonth(sheet, toDate) {
  const rows = sheet.rows();
  const order = [...rows.keys()].sort((a, b) => a - b);
  for (const n of order) {
    // The month's own dates: the row also carries the last days of the month before.
    const byMonth = new Map();
    rows.get(n).forEach((v, col) => {
      const d = toDate(v);
      if (d) byMonth.set(d.slice(0, 7), [...(byMonth.get(d.slice(0, 7)) || []), [col, d]]);
    });
    const hit = [...byMonth].find(([ym, cells]) => {
      const days = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0)).getUTCDate();
      return cells.length === days && new Set(cells.map(c => c[1])).size === days;
    });
    if (!hit) continue;
    const [ym, cells] = hit;
    // Names are in the leftmost column that has text beneath the dates.
    const below = order.filter(x => x > n && x <= n + 40);
    const nameCol = Math.min(...below.flatMap(r => [...rows.get(r)].filter(([, v]) => typeof v === "string").map(([col]) => col)));
    const people = [];
    for (const r of order.filter(x => x > n)) {
      const row = rows.get(r);
      // Totals under the names are numbers, and end the list.
      if (cells.filter(([col]) => typeof row.get(col) === "number").length > 5) break;
      const name = row.get(nameCol);
      if (typeof name !== "string" || !name.trim()) continue;
      people.push({ name: name.trim(), days: cells.map(([col, date]) => [date, String(row.get(col) ?? "").trim().toUpperCase()]) });
    }
    if (!people.length) return null;
    const total = people.length * cells.length;
    const filled = people.reduce((k, p) => k + p.days.filter(d => d[1]).length, 0);
    return { ym, sheet: sheet.name, people, filled: filled / total };
  }
  return null;
}

// "Total AL Entitlement" per person, from the tab that has such a column.
function readEntitlements(sheets, toDate) {
  for (const s of sheets) {
    if (!/\bAL\b|annual/i.test(s.name)) continue;
    const rows = s.rows();
    let year = null;
    for (const n of [...rows.keys()].sort((a, b) => a - b)) {
      const cells = [...rows.get(n)];
      if (!year && cells.some(([, v]) => /this year/i.test(v))) year = cells.map(([, v]) => toDate(v)).find(Boolean)?.slice(0, 4) || null;
      const nameCol = cells.find(([, v]) => /^\s*staff\s+name\s*$/i.test(v))?.[0];
      const totalCol = cells.find(([, v]) => /^\s*total\s+AL\s+entitlement/i.test(v))?.[0];
      if (nameCol == null || totalCol == null) continue;
      if (!year) return null;
      const list = [...rows].filter(([r, row]) => r > n && typeof row.get(nameCol) === "string" && typeof row.get(totalCol) === "number")
        .map(([, row]) => ({ name: row.get(nameCol).trim(), days: row.get(totalCol) }));
      return { year: Number(year), sheet: s.name, list };
    }
  }
  return null;
}

export async function readRoster(file) {
  const { sheets, toDate } = openWorkbook(new Uint8Array(await file.arrayBuffer()));
  const months = [];
  sheets.forEach(s => { const m = readMonth(s, toDate); if (m && !months.some(x => x.ym === m.ym)) months.push(m); });
  return { months: months.sort((a, b) => a.ym.localeCompare(b.ym)), al: readEntitlements(sheets, toDate) };
}
