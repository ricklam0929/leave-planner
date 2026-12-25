import writeXlsxFile from "write-excel-file/browser";

const HEAD = "#12301C", LIGHT = "#E8EDEA", LINE = "#C9D3CC", GOLD = "#F6DFAE", WEEKEND = "#F3F5F4", RED = "#B42318";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEAVE_COLS = ["OFF", "AL", "PH", "CCL", "PL", "SPL", "BL", "RO"];
const SHIFTS = ["A", "C"];
const ROSTER_ONLY = ["SL", "HL", "ML", "MRL", "CPL", "NPL", "BT", "TR"]; // recorded from the final roster
const NO_PLACE = [...SHIFTS, "PL", "SPL", ...ROSTER_ONLY]; // don't count towards the daily limit
const box = { borderStyle: "thin", borderColor: LINE };
const head = (value, extra) => ({ value, fontWeight: "bold", color: "#FFFFFF", backgroundColor: HEAD, align: "center", ...box, ...extra });

// 1 -> A, 27 -> AA
function col(n) { let s = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; }

// One row per person, one column per day, with totals that are live formulas.
function rosterSheet({ monthName, year, month, people, requests, labels, limit, types }) {
  const days = new Date(year, month + 1, 0).getDate();
  const key = d => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const list = Array.from({ length: days }, (_, i) => i + 1);
  const cell = new Map(requests.filter(r => r.status !== "rejected").map(r => [`${r.memberId}|${r.date}`, r]));
  const labelOf = d => labels.filter(l => l.date === key(d));
  const FIRST = 5, last = FIRST + people.length - 1; // Excel rows holding people
  const shade = d => {
    if (labelOf(d).some(l => l.isPH)) return GOLD;
    return [0, 6].includes(new Date(year, month, d).getDay()) ? WEEKEND : undefined;
  };
  const rows = [
    [{ value: `Leave roster, ${monthName} ${year}`, fontWeight: "bold", fontSize: 14 }],
    [{ value: "Brackets, like (RO), mean waiting for approval. Those aren't in each person's totals. Places taken leaves out shifts, PL, SPL and the OFF days within them.", color: "#475569" }],
    [head("", { align: "left" }), ...list.map(d => head(WEEKDAYS[new Date(year, month, d).getDay()])), ...LEAVE_COLS.map(() => head("")), head("")],
    [head("Name", { align: "left" }), ...list.map(d => head(d)), ...LEAVE_COLS.map(t => head(t)), head("Total")],
  ];
  people.forEach((m, i) => {
    const n = FIRST + i;
    const range = `$B${n}:$${col(days + 1)}${n}`;
    const mine = list.map(d => cell.get(`${m.id}|${key(d)}`));
    const count = t => mine.filter(r => r && r.type === t && r.status !== "pending").length;
    rows.push([
      { value: m.name, fontWeight: "bold", ...box },
      ...list.map((d, k) => {
        const r = mine[k];
        if (!r) return { value: null, backgroundColor: shade(d), ...box };
        const t = types[r.type] || {};
        return { value: r.status === "pending" ? `(${r.type})` : r.type, align: "center", backgroundColor: r.status === "pending" ? "#FFFFFF" : t.bg, color: t.ink, ...box };
      }),
      ...LEAVE_COLS.map(t => ({ value: count(t), type: Number, formula: `COUNTIF(${range},"${t}")`, align: "center", ...box })),
      { value: LEAVE_COLS.reduce((s, t) => s + count(t), 0), type: Number, formula: `SUM(${col(days + 2)}${n}:${col(days + 1 + LEAVE_COLS.length)}${n})`, align: "center", fontWeight: "bold", backgroundColor: LIGHT, ...box },
    ]);
  });
  const total = { fontWeight: "bold", backgroundColor: LIGHT, align: "center", ...box };
  rows.push([
    { ...total, value: `Places (max ${limit})`, align: "left" },
    ...list.map((d, k) => {
      const c = col(k + 2), range = `${c}${FIRST}:${c}${last}`;
      const day = people.map(m => cell.get(`${m.id}|${key(d)}`)).filter(Boolean);
      const away = day.filter(x => !x.noPlace).length;
      // OFF and PH days inside someone's PL or SPL look like any other to a
      // formula, so they're taken off as a number.
      const within = day.filter(x => x.noPlace && !NO_PLACE.includes(x.type)).length;
      return { ...total, value: away, type: Number, formula: `COUNTA(${range})${NO_PLACE.map(t => `-COUNTIF(${range},"${t}")`).join("")}${within ? `-${within}` : ""}`, color: away > limit ? RED : undefined };
    }),
    ...[...LEAVE_COLS, "Total"].map((t, k) => {
      const c = col(days + 2 + k);
      const sum = people.reduce((s, m) => s + list.filter(d => { const r = cell.get(`${m.id}|${key(d)}`); return r && r.status !== "pending" && (t === "Total" ? LEAVE_COLS.includes(r.type) : r.type === t); }).length, 0);
      return { ...total, value: sum, type: Number, formula: `SUM(${c}${FIRST}:${c}${last})` };
    }),
  ]);
  const marked = list.flatMap(d => labelOf(d).map(l => `${d} ${monthName.slice(0, 3)}: ${l.text}`));
  if (marked.length) rows.push([], [{ value: "Public holidays and events", fontWeight: "bold" }], ...marked.map(value => [{ value }]));
  return {
    sheet: "Roster", data: rows, orientation: "landscape", stickyRowsCount: 4, stickyColumnsCount: 1, showGridLines: false,
    columns: [{ width: 18 }, ...list.map(() => ({ width: 5.5 })), ...LEAVE_COLS.map(() => ({ width: 6 })), { width: 7 }],
  };
}

function tableSheet(sheet, titles, widths, rows, options) {
  return {
    sheet, stickyRowsCount: 1, showGridLines: false, columns: widths.map(width => ({ width })), ...options,
    data: [titles.map(t => head(t, { align: "left", wrap: true })), ...rows.map(r => r.map(v => ({
      ...box, ...(v instanceof Date ? { value: v, type: Date, format: "d mmm yyyy" } : typeof v === "number" ? { value: v, align: "left" } : { value: v ?? null, wrap: true }),
    })))],
  };
}

// Print each sheet one page wide (Excel's "fit all columns on one page"),
// which the library has no option for.
const fitToWidth = { files: { transform: { "xl/worksheets/sheet{id}.xml": { transform: xml => xml
  .replace(/(<worksheet[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>')
  .replace("<pageSetup ", '<pageSetup fitToWidth="1" fitToHeight="0" ') } } } };

export async function downloadReport(report) {
  const { monthName, year, month, balances, requestRows } = report;
  const blob = await writeXlsxFile([
    rosterSheet(report),
    tableSheet("Balances", ["Name", `AL entitled ${year}`, "AL booked", "AL left", "PH booked", `PH left, end ${monthName.slice(0, 3)}`, "CCL a year", "CCL booked", "PL total", "PL booked", "PL left", "SPL total", "SPL booked", "SPL left"], [18, 12, 11, 9, 11, 12, 11, 12, 9, 11, 8, 10, 12, 9], balances, { orientation: "landscape", stickyColumnsCount: 1 }),
    tableSheet("Requests", ["Date", "Day", "Name", "Type", "Status", "Reason", "Manager note", "Requested on"], [13, 7, 18, 26, 18, 30, 34, 14], requestRows, { orientation: "landscape" }),
  ], { fontFamily: "Calibri", fontSize: 11, features: [fitToWidth] }).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `leave-report-${year}-${String(month + 1).padStart(2, "0")}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
