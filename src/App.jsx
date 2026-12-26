import { useState, useEffect, useRef, useMemo, memo, useCallback } from "react";
import {
  Calendar as CalendarDays, CaretLeft as ChevronLeft, CaretRight as ChevronRight, CaretDown as ChevronDown,
  Plus, X, Users, Tag, Lock, Gear as SettingsIcon, ClipboardText as ClipboardList,
  PencilSimple as Pencil, Trash as Trash2, Key, DownloadSimple as Download, Warning as AlertTriangle,
  ShieldWarning as ShieldAlert, LockOpen as Unlock, Clock, CheckCircle as CheckCircle2, SignOut as LogOut,
  ArrowCounterClockwise, UserSwitch, SignIn, MagnifyingGlass, CaretUp as ChevronUp, BookOpen,
} from "@phosphor-icons/react";
import { loadTable, saveChanges, discardChanges, loadSettings, saveSettings } from "./supabaseClient";
import RuleBook from "./RuleBook";

// Custom icons (not in @phosphor-icons/react as imported, or a specific
// variant of one that is) -- same size/className API as the package icons
// so they drop into existing call sites unchanged.
function BeachCalendarLogo({ size = 24, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="14">
      {/* calendar frame + spiral rings */}
      <rect x="24" y="88" width="208" height="144" rx="18" />
      <line x1="24" y1="128" x2="232" y2="128" />
      <rect x="54" y="44" width="20" height="56" rx="10" />
      <rect x="118" y="44" width="20" height="56" rx="10" />
      <rect x="182" y="44" width="20" height="56" rx="10" />
      {/* sun */}
      <circle cx="176" cy="168" r="14" />
      <line x1="176" y1="140" x2="176" y2="150" />
      <line x1="176" y1="186" x2="176" y2="196" />
      <line x1="204" y1="168" x2="194" y2="168" />
      <line x1="158" y1="168" x2="148" y2="168" />
      <line x1="196" y1="148" x2="189" y2="155" />
      <line x1="163" y1="181" x2="156" y2="188" />
      <line x1="156" y1="148" x2="163" y2="155" />
      <line x1="189" y1="181" x2="196" y2="188" />
      {/* umbrella */}
      <path d="M58,182 Q98,138 138,182" />
      <line x1="98" y1="150" x2="106" y2="212" />
      <path d="M106,212 Q112,222 118,220" />
      <path d="M90,222 Q95,228 100,222" />
      {/* dunes */}
      <path d="M32,232 Q76,182 128,232" />
      <path d="M84,232 Q152,168 224,232" />
    </svg>
  );
}
function CalendarDuotoneIcon({ size = 24, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} fill="currentColor">
      <path d="M216,48V88H40V48a8,8,0,0,1,8-8H208A8,8,0,0,1,216,48Z" opacity="0.2" />
      <path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-96-88v64a8,8,0,0,1-16,0V132.94l-4.42,2.22a8,8,0,0,1-7.16-14.32l16-8A8,8,0,0,1,112,120Zm59.16,30.45L152,176h16a8,8,0,0,1,0,16H136a8,8,0,0,1-6.4-12.8l28.78-38.37A8,8,0,1,0,145.07,132a8,8,0,1,1-13.85-8A24,24,0,0,1,176,136,23.76,23.76,0,0,1,171.16,150.45Z" />
    </svg>
  );
}
function TelegramLogoIcon({ size = 24, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="16">
      <path d="M80,134.87,170.26,214a8,8,0,0,0,13.09-4.21L224,33.22a1,1,0,0,0-1.34-1.15L20,111.38A6.23,6.23,0,0,0,21,123.3Z" />
      <line x1="80" y1="134.87" x2="223.41" y2="32.09" />
      <path d="M124.37,173.78,93.76,205.54A8,8,0,0,1,80,200V134.87" />
    </svg>
  );
}
function CloudWarningIcon({ size = 24, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="16">
      <path d="M80,128a80,80,0,1,1,80,80H72A56,56,0,1,1,85.92,97.74" fill="none" />
      <line x1="160" y1="128" x2="160" y2="88" fill="none" />
      <circle cx="160" cy="164" r="12" stroke="none" />
    </svg>
  );
}

// Muted, ink-toned register (all pulled to the same low-chroma family as the
// hunter brand color), rebuilt around the forest-green + gold identity.
// OFF intentionally reuses the brand's own pale-sage accent (#98B5A1) since
// "day off" is the most neutral type; every other type sits off the brand
// hue so it never reads as UI chrome. All pairs verified >=4.5:1 contrast.
// bg/ink/line draw the chip; dot is the stronger tone for small marks.
const LEAVE_TYPES = {
  A:   { label: "A", full: "Shift A", bg: "#FFFFFF", ink: "#2E4A45", line: "#7C9691", dot: "#2E4A45" },
  C:   { label: "C", full: "Shift C", bg: "#FFFFFF", ink: "#6B4E36", line: "#B39A84", dot: "#8A6B4F" },
  OFF: { label: "OFF", full: "Day Off", bg: "#E0EBE3", ink: "#1B2E20", line: "#BCD1C3", dot: "#98B5A1" },
  AL:  { label: "AL", full: "Annual Leave", bg: "#C3DBF1", ink: "#113A5F", line: "#93BCE0", dot: "#3D7DB8" },
  PH:  { label: "PH", full: "Public Holiday", bg: "#F8D3B5", ink: "#5A2A05", line: "#E6AE80", dot: "#C8692A" },
  BL:  { label: "BL", full: "Birthday Leave", bg: "#F8E9B4", ink: "#4A3800", line: "#E0C873", dot: "#C9A227" },
  CCL: { label: "CCL", full: "Child Care Leave", bg: "#EDC9DE", ink: "#5A1B41", line: "#D69DBD", dot: "#AD4F86" },
  RO:  { label: "RO", full: "Time in-lieu Off", bg: "#D5DAE1", ink: "#27303D", line: "#AEB7C3", dot: "#667080" },
  PL:  { label: "PL",  full: "Paternity Leave",    bg: "#B2DFD8", ink: "#0B433E", line: "#7FC4B9", dot: "#1F8A7F" },
  SPL: { label: "SPL", full: "Shared Parental Leave", bg: "#DDE5AE", ink: "#39430C", line: "#BECB78", dot: "#8A9A2B" },
  // Only ever recorded from the final roster: can't be requested, and use no balance.
  ...Object.fromEntries(Object.entries({ NPL: "No Pay Leave", TR: "Training" })
    .map(([k, full]) => [k, { label: k, full, rosterOnly: true, bg: "#EAE6DD", ink: "#3F382A", line: "#CFC7B6", dot: "#8C8068" }])),
};
// One look for a leave type everywhere: solid for time off, outlined for a
// working shift (someone who is in), dashed while waiting for approval.
function typeStyle(type, pending = false) {
  const t = LEAVE_TYPES[type] || { bg: "#E2E8F0", ink: "#1E293B", line: "#94A3B8", dot: "#64748B" };
  return pending
    ? { backgroundColor: "#fff", color: "#1E293B", border: `1px dashed ${t.dot}` }
    : { backgroundColor: t.bg, color: t.ink, border: `1px solid ${SHIFT_CODES.includes(type) ? t.line : t.bg}` };
}
// On the calendar the type's stronger tone marks the leading edge (.day-chip).
function dayChip(type, pending = false) {
  if (pending || SHIFT_CODES.includes(type)) return { className: "day-chip", style: typeStyle(type, pending) };
  const { backgroundColor, color } = typeStyle(type);
  return { className: "day-chip day-chip-edge", style: { backgroundColor, color, "--edge": LEAVE_TYPES[type]?.dot || "#62736A" } };
}
function TypeChip({ type, children, className = "" }) {
  return <span title={LEAVE_TYPES[type]?.full} className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${className}`} style={typeStyle(type)}>{type}{children}</span>;
}
const LEAVE_KEYS = Object.keys(LEAVE_TYPES).filter(k => !LEAVE_TYPES[k].rosterOnly);

// Paternity Leave (PL) and Shared Parental Leave (SPL): one-off entitlements in
// working days, given to specific members in Manager > Team, both to be used
// inside one date window (the year from the child's birth). They do NOT reset
// each calendar year, and pending requests count too so they can't be
// over-booked. The stored field names date from when both were one "GPL" type.
const PARENTAL_FIELDS = { PL: "gplBalance", SPL: "splBalance" };
const PARENTAL_KEYS = Object.keys(PARENTAL_FIELDS);
function parentalTotal(m, type) { return Number(m?.[PARENTAL_FIELDS[type]]) || 0; }
function parentalTaken(requests, memberId, type) { return requests.filter(r => r.memberId === memberId && r.type === type && r.status !== "rejected").length; }
function parentalTypesOf(m) { return PARENTAL_KEYS.filter(t => parentalTotal(m, t) > 0); }
function leaveKeysFor(m) { return LEAVE_KEYS.filter(k => !PARENTAL_FIELDS[k] || parentalTotal(m, k) > 0); }
// Older bookings made as "GPL" are paternity leave.
function withParentalTypes(rows) { return rows.map(r => r.type === "GPL" ? { ...r, type: "PL" } : r); }
// Days still to book, against roughly how many working days (5 in 7, less
// public holidays) are left in the window that have nothing booked on them.
function parentalPlan(m, requests, labels) {
  const types = parentalTypesOf(m).map(type => ({ type, total: parentalTotal(m, type), left: Math.max(parentalTotal(m, type) - parentalTaken(requests, m.id, type), 0) }));
  if (!types.length) return null;
  const left = types.reduce((n, t) => n + t.left, 0);
  if (!m.gplEnd) return { types, left, room: null };
  const today = todayStr(), from = m.gplStart && m.gplStart > today ? m.gplStart : today;
  const busy = new Set(requests.filter(r => r.memberId === m.id && r.status !== "rejected" && !SHIFT_CODES.includes(r.type)).map(r => r.date));
  const holidays = new Set((labels || []).filter(l => isPHLabel(l.text)).map(l => l.date));
  const free = from <= m.gplEnd ? dateRangeArr(from, m.gplEnd).filter(d => !busy.has(d)) : [];
  return { types, left, end: m.gplEnd, room: Math.max(Math.floor((free.length * 5) / 7) - free.filter(d => holidays.has(d)).length, 0) };
}
// Shift codes represent presence (working a shift), not absence — they never
// count as a keyholder being away, so they're excused from the overlap rule.
const SHIFT_CODES = ["A", "C"];
const NUM_MONTHS = 2;
const LOCK_DAY = 18;
const REPORT_DAY = 15;
// Vivid, high-saturation on purpose — distinct in kind (not just hue) from
// the muted leave-type chip palette below, so a day marker never reads as
// "just another leave chip."
const PH_LABEL_COLOR = "#E8B14D"; // brand gold accent
const EVENT_LABEL_COLOR = "#7C3AED";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function pad(n) { return String(n).padStart(2, "0"); }
function toDateStr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseDateStr(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function addDaysStr(dateStr, n) { const d = parseDateStr(dateStr); d.setDate(d.getDate() + n); return toDateStr(d); }
function todayStr() { return toDateStr(new Date()); }
function firstUnlockedMonthStr() {
  // From the LOCK_DAY the next month is auto-locked too, so skip to the one after
  const t = new Date();
  const add = t.getDate() >= LOCK_DAY ? 2 : 1;
  return toDateStr(new Date(t.getFullYear(), t.getMonth() + add, 1));
}
function firstUnlockedMonth() {
  const d = parseDateStr(firstUnlockedMonthStr());
  return { year: d.getFullYear(), month: d.getMonth() };
}
function fmtTs(iso) { if (!iso) return null; const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${String(d.getFullYear()).slice(2)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtDate(iso) { if (!iso) return ""; const d = parseDateStr(iso); if (isNaN(d.getTime())) return iso; return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0,3)}`; }
// "PH", "PH - Christmas Day", "PH: Labour Day" -- but not "Photoshoot".
function isPHLabel(text) { return typeof text === "string" && /^\s*PH(?![A-Za-z])/i.test(text); }
// What each PH label does for PH balances, by date: "earn" gives everyone a PH
// day, "none" is a holiday that gives none, and "closed" is a day the store
// doesn't open: no PH day earned, none used, and no daily places. The manager
// can set it per label (`ph`). Otherwise the first day of Chinese New Year is
// closed, and a Monday labelled because the holiday fell on Sunday gives none.
const PH_KINDS = { earn: "Gives a PH day", none: "No PH day", closed: "Store closed, no PH day" };
const phKindCache = new WeakMap();
function phKinds(labels) {
  if (!labels) return new Map();
  let kinds = phKindCache.get(labels);
  if (kinds) return kinds;
  kinds = new Map();
  const ph = labels.filter(l => l.date && isPHLabel(l.text)).sort((a, b) => a.date.localeCompare(b.date));
  const cnyYears = new Set();
  ph.forEach(l => {
    const year = l.date.slice(0, 4), cny = /chinese new year|lunar new year|\bcny\b/i.test(l.text) && !/\beve\b/i.test(l.text);
    let kind = "earn";
    if (cny && !cnyYears.has(year)) { kind = "closed"; cnyYears.add(year); }
    else if (parseDateStr(l.date).getDay() === 1 && ph.some(x => x.date === addDaysStr(l.date, -1))) kind = "none";
    if (l.ph || !kinds.has(l.date)) kinds.set(l.date, l.ph || kind);
  });
  phKindCache.set(labels, kinds);
  return kinds;
}
function isClosedDay(labels, date) { return phKinds(labels).get(date) === "closed"; }
function phDaysEarned(labels, year) { return phEarnedByMonth(labels, year).reduce((a, b) => a + b, 0); }
function getLabelColor(text) { return isPHLabel(text) ? PH_LABEL_COLOR : EVENT_LABEL_COLOR; }
function getLabelInk(text) { return isPHLabel(text) ? "#6B4700" : "#5B21B6"; }
function getLabelBg(text) { return isPHLabel(text) ? "rgba(232,177,77,0.14)" : "rgba(124,58,237,0.08)"; }


function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);
  const weeks = [];
  for (let w = 0; w < 6; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) { const date = new Date(gridStart); date.setDate(gridStart.getDate() + w * 7 + d); week.push(date); }
    weeks.push(week);
  }
  while (weeks.length > 0) { const lw = weeks[weeks.length - 1]; if (lw.every(d => d.getMonth() !== month)) weeks.pop(); else break; }
  return weeks;
}
function dateRangeArr(startStr, endStr) {
  const start = parseDateStr(startStr), end = parseDateStr(endStr);
  const arr = []; let cur = new Date(start);
  while (cur <= end) { arr.push(toDateStr(cur)); cur.setDate(cur.getDate() + 1); } return arr;
}
function isMonthLocked(year, month) {
  const today = new Date();
  const cy = today.getFullYear(), cm = today.getMonth(), cd = today.getDate();
  const ti = year * 12 + month, ci = cy * 12 + cm;
  if (ti <= ci) return true;
  if (ti === ci + 1 && cd >= LOCK_DAY) return true;
  return false;
}
function isDateLocked(dateStr, lockedSet) {
  const d = parseDateStr(dateStr);
  if (isMonthLocked(d.getFullYear(), d.getMonth())) return true;
  return lockedSet ? lockedSet.has(dateStr) : false;
}
function buildLockedSet(ranges) {
  const set = new Set();
  (ranges || []).forEach(r => {
    if (r.start && r.end && parseDateStr(r.end) >= parseDateStr(r.start))
      dateRangeArr(r.start, r.end).forEach(d => set.add(d));
  }); return set;
}
function isApproved(r) { return r.status !== "pending" && r.status !== "rejected"; }
// Counts toward a day's slot limit: pending or approved, anything except a
// working shift (A/C means present, not away).
function countsAsLeave(r) { return r.status !== "rejected" && !SHIFT_CODES.includes(r.type); }
// Days that belong to someone's PL or SPL without being PL/SPL themselves: OFF
// and PH days joined to it with nothing else in between. Kept per list, since
// lists are never changed in place.
// `parentalDates` is all of one member's dates (Map date -> type) in such leave.
function parentalDates(types) {
  const dates = new Set();
  types.forEach((type, date) => {
    if (!PARENTAL_FIELDS[type]) return;
    dates.add(date);
    for (const step of [-1, 1]) for (let d = addDaysStr(date, step); ["OFF", "PH"].includes(types.get(d)); d = addDaysStr(d, step)) dates.add(d);
  });
  return dates;
}
// The OFF rules don't apply to PL and SPL, so those days are left out of the
// count and end a stretch, as if nothing were entered.
function withoutParental(types) {
  const skip = parentalDates(types);
  return skip.size ? new Map([...types].filter(([d]) => !skip.has(d))) : types;
}
const parentalRestCache = new WeakMap();
function parentalRestDays(requests) {
  let days = parentalRestCache.get(requests);
  if (days) return days;
  days = new Set();
  const byMember = new Map();
  requests.forEach(r => { if (r.status !== "rejected") { if (!byMember.has(r.memberId)) byMember.set(r.memberId, new Map()); byMember.get(r.memberId).set(r.date, r.type); } });
  byMember.forEach((types, id) => parentalDates(types).forEach(d => days.add(`${id}|${d}`)));
  parentalRestCache.set(requests, days);
  return days;
}
// Takes one of the day's places. PL and SPL, and the OFF and PH days within
// them, don't: they run for weeks and are a legal entitlement, so they
// shouldn't use up the team's places. (They still count as being away for the
// keyholder rule.) `all` is every booking, needed to see what an OFF belongs to.
// Approved PL or SPL, or a rest day within it.
function onParental(r, all) { return isApproved(r) && (!!PARENTAL_FIELDS[r.type] || parentalRestDays(all).has(`${r.memberId}|${r.date}`)); }
function takesPlace(r, all) { return countsAsLeave(r) && !LEAVE_TYPES[r.type]?.rosterOnly && !PARENTAL_FIELDS[r.type] && !parentalRestDays(all).has(`${r.memberId}|${r.date}`); }

// ===================== Leave rules from 2027 =====================
// AL is a per-year entitlement set per member (default 14). PH is earned
// automatically: one credit per public holiday labelled on the calendar,
// usable from the 1st of the month it falls in and carried forward until
// used, with at most 4 held at once -- a holiday earned while already holding
// 4 is lost. Earlier years keep the old manager-set AL/PH balances.
const RULES_FROM_YEAR = 2027;
const DEFAULT_AL_ENTITLEMENT = 14;
const AL_H1_TARGET = 0.45;
const PH_MAX_HELD = 4;
function usesNewRules(year) { return year >= RULES_FROM_YEAR; }
function alEntitlementOf(m, year) { return usesNewRules(year) ? Number(m.alEntitlements?.[year] ?? DEFAULT_AL_ENTITLEMENT) || 0 : Number(m.alBalance) || 0; }
// Manager's running "Actual" balance; falls back to the entitlement until set.
function alActualOf(m, year) { return usesNewRules(year) ? Number(m.alActuals?.[year] ?? alEntitlementOf(m, year)) || 0 : Number(m.alActual ?? m.alBalance) || 0; }
// AL still open to book. From 2027 every AL day of the year counts, including
// days in months that have since locked, so nobody can go past their
// entitlement just because "Actual" wasn't lowered by hand. A lower "Actual"
// still limits further, and a higher one (extra days granted) raises the total.
function alLeftOf(requests, m, year) {
  const actual = alActualOf(m, year);
  const left = actual - plannedAheadCount(requests, m.id, "AL", year);
  if (!usesNewRules(year)) return left;
  return Math.min(left, Math.max(alEntitlementOf(m, year), actual) - memberYearRequests(requests, m.id, "AL", year).length);
}
function memberYearRequests(requests, memberId, type, year) {
  return requests.filter(r => r.memberId === memberId && r.type === type && r.status !== "rejected" && r.date.startsWith(`${year}-`));
}
// Approved or pending days in months the calendar hasn't locked yet.
function plannedAheadCount(requests, memberId, type, year) {
  return memberYearRequests(requests, memberId, type, year).filter(r => { const d = parseDateStr(r.date); return !isMonthLocked(d.getFullYear(), d.getMonth()); }).length;
}
function alUtilization(requests, m, year) {
  const entitlement = alEntitlementOf(m, year);
  const applied = memberYearRequests(requests, m.id, "AL", year);
  const h1 = applied.filter(r => r.date <= `${year}-06-30`).length;
  const h1Target = Math.ceil(entitlement * AL_H1_TARGET);
  return { entitlement, applied: applied.length, pct: entitlement > 0 ? Math.round((applied.length / entitlement) * 100) : 0, h1, h1Target, h1Behind: h1 < h1Target };
}
// Public holidays earned per month (Jan..Dec), from the calendar's PH labels.
function phEarnedByMonth(labels, year) {
  const earned = Array(12).fill(0);
  phKinds(labels).forEach((kind, d) => { if (kind === "earn" && d.startsWith(`${year}-`)) earned[Number(d.slice(5, 7)) - 1]++; });
  return earned;
}
// CCL from 2027 is earned through the year rather than all on 1 Jan: by
// month m the member has earned ceil(entitlement x (m+1)/12) -- a 6-day
// entitlement gives 1 day at the start of Jan, Mar, May, Jul, Sep and Nov.
function cclEarnedByMonth(entitlement) {
  const total = Math.max(Number(entitlement) || 0, 0);
  const cum = m => Math.min(total, Math.ceil((total * (m + 1)) / 12));
  return Array.from({ length: 12 }, (_, m) => cum(m) - (m ? cum(m - 1) : 0));
}
// Month-by-month balance of an earned leave type. `available` = carried in +
// earned this month (up to `cap` held); `shortfall` > 0 means that month
// uses more than is held. Unused days carry forward until used.
function creditLedger(earned, useDates, year, cap = Infinity) {
  const used = Array(12).fill(0);
  useDates.forEach(d => { if (d.startsWith(`${year}-`)) used[Number(d.slice(5, 7)) - 1]++; });
  let held = 0;
  return earned.map((e, m) => {
    const add = Math.min(e, Math.max(cap - held, 0));
    const available = held + add;
    const shortfall = Math.max(used[m] - available, 0);
    held = available - used[m] + shortfall;
    return { earned: e, forfeited: e - add, available, used: used[m], shortfall, left: held };
  });
}
// Months (0-11) where adding new requests creates or deepens a shortfall.
function shortfallIntroduced(before, after) { return after.map((r, i) => (r.shortfall > before[i].shortfall ? i : -1)).filter(i => i >= 0); }
function memberPhLedger(requests, labels, memberId, year, extraDates = []) {
  const dates = memberYearRequests(requests, memberId, "PH", year).map(r => r.date).concat(extraDates).filter(d => !isClosedDay(labels, d));
  return creditLedger(phEarnedByMonth(labels, year), dates, year, PH_MAX_HELD);
}
// One member's balances for the year being planned, as shown to them and in
// Team Members. `behind` compares AL booked so far with an even pace (to the
// June target, then to the year's entitlement), so only people who are really
// behind are flagged rather than everyone who hasn't finished yet.
function memberBalances(m, requests, labels, year) {
  const open = firstUnlockedMonth();
  const idx = open.year === year ? open.month : 0;
  const u = alUtilization(requests, m, year);
  const ph = memberPhLedger(requests, labels, m.id, year)[idx];
  const firstHalf = idx < 6;
  const booked = firstHalf ? u.h1 : u.applied;
  const goal = firstHalf ? u.h1Target : u.entitlement;
  const expected = Math.floor(firstHalf ? (goal * idx) / 6 : (goal * idx) / 12);
  return {
    month: MONTH_NAMES[idx], alLeft: alLeftOf(requests, m, year), alTotal: u.entitlement, applied: u.applied,
    ph: ph.shortfall > 0 ? -ph.shortfall : ph.left, phAtCap: ph.left >= PH_MAX_HELD,
    hasCcl: (Number(m.cclBalance) || 0) > 0, ccl: Math.max(memberCclLedger(requests, m, year)[idx].left, 0),
    parental: parentalPlan(m, requests, labels),
    booked, goal, by: firstHalf ? "30 Jun" : "31 Dec", behind: booked < expected,
  };
}
// Short notes on what needs attention, worst first.
function balanceFlags(b) {
  const flags = [];
  if (b.alLeft < 0) flags.push({ bad: true, text: `${-b.alLeft} AL over` });
  if (b.ph < 0) flags.push({ bad: true, text: `${-b.ph} PH over` });
  const pp = b.parental;
  if (pp && pp.left > 0 && pp.room !== null) {
    const names = pp.types.filter(t => t.left).map(t => t.type).join(" and ");
    if (pp.left > pp.room) flags.push({ bad: true, text: `${pp.left - pp.room} ${names} day${pp.left - pp.room !== 1 ? "s" : ""} won't fit by ${fmtDate(pp.end)}` });
    else if (pp.left > pp.room * 0.6) flags.push({ text: `Book ${names} now: ${pp.left} days to go, about ${pp.room} working days left by ${fmtDate(pp.end)}` });
  }
  if (b.behind) flags.push({ text: `AL behind: ${b.booked} of ${b.goal} by ${b.by}` });
  if (b.phAtCap) flags.push({ text: `Holding ${PH_MAX_HELD} PH, use some` });
  return flags;
}
function memberCclLedger(requests, member, year, extraDates = []) {
  const dates = memberYearRequests(requests, member.id, "CCL", year).map(r => r.date).concat(extraDates);
  return creditLedger(cclEarnedByMonth(member.cclBalance), dates, year);
}
// Unbroken run of dates around `date` for which has(date) is true.
function stretchAround(date, has) {
  let from = date, to = date;
  while (has(addDaysStr(from, -1))) from = addDaysStr(from, -1);
  while (has(addDaysStr(to, 1))) to = addDaysStr(to, 1);
  return dateRangeArr(from, to);
}
// 7-day rule: a leave needs 2 OFF for every full 7 days it lasts. Counted over
// the whole unbroken stretch, wherever in it the OFF days fall. `before` is
// the member's bookings before an edit: a stretch that was already short may
// still be edited as long as it doesn't lose an OFF.
function minOffFor(days) { return Math.floor(days / 7) * OFF_PER_WEEK; }
function sevenDayRuleError(requests, member, entries, before = null) {
  const typesOf = rs => new Map(rs.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  const all = typesOf(requests), was = before && typesOf(before);
  entries.forEach(e => all.set(e.date, e.type));
  const types = withoutParental(all);
  const done = new Set();
  for (const e of entries) {
    if (done.has(e.date) || !types.has(e.date)) continue;
    const days = stretchAround(e.date, d => types.has(d));
    days.forEach(d => done.add(d));
    const count = map => days.filter(d => map.get(d) === "OFF").length;
    const off = count(types), min = minOffFor(days.length);
    if (off >= min || (was && off >= count(was))) continue;
    return `${fmtDate(days[0])} – ${fmtDate(days[days.length - 1])}: ${days.length} days in a row with ${off} OFF, but it needs at least ${min} (${OFF_PER_WEEK} for every full 7 days). Please change ${min - off} more to OFF.`;
  }
  return null;
}
function keyholderClashError(requests, members, member, entries) {
  if (!member.isKeyholder) return null;
  const others = new Set(members.filter(m => m.id !== member.id && m.isKeyholder).map(m => m.id));
  for (const e of entries) {
    if (SHIFT_CODES.includes(e.type)) continue;
    const clash = requests.find(r => others.has(r.memberId) && r.date === e.date && countsAsLeave(r));
    if (clash) return `${members.find(m => m.id === clash.memberId)?.name || "Another keyholder"} (keyholder) is already off on ${fmtDate(e.date)}. Two keyholders can't be off on the same day.`;
  }
  return null;
}
// OFF cap: at most 2 OFF for every 7 days, or part of 7, in a row. Checked on
// the request itself, on the run of leave it joins, and on the whole unbroken
// stretch including working shifts, so splitting a request or padding it with
// shifts doesn't get round it.
const OFF_PER_WEEK = 2;
function maxOffFor(days) { return Math.ceil(days / 7) * OFF_PER_WEEK; }
const PARENTAL_NOTE = "PL and SPL have no minimum or maximum OFF days. Still mark days off as OFF, or each one uses up a PL or SPL day.";
function offRangeText(days) {
  const min = minOffFor(days), max = maxOffFor(days);
  return min === max ? `Needs ${min}.` : min ? `Needs ${min} to ${max}.` : `Up to ${max} allowed.`;
}
function offCapError(requests, member, entries, before = null) {
  const wasOff = new Set((before || []).filter(r => r.memberId === member.id && r.status !== "rejected" && r.type === "OFF").map(r => r.date));
  const all = new Map(requests.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  entries.forEach(e => all.set(e.date, e.type));
  const types = withoutParental(all);
  const offDates = entries.filter(e => e.type === "OFF" && types.has(e.date)).map(e => e.date);
  if (!offDates.length) return null;
  // An edit's days needn't be next to each other, so only a new request is
  // also measured on its own.
  const stretches = before ? [] : [entries.map(e => e.date).filter(d => types.has(d)).sort()];
  offDates.forEach(d => stretches.push(stretchAround(d, x => types.has(x) && !SHIFT_CODES.includes(types.get(x))), stretchAround(d, x => types.has(x))));
  for (const days of stretches) {
    const off = days.filter(d => types.get(d) === "OFF").length;
    const max = maxOffFor(days.length);
    if (off > max && !(before && off <= days.filter(d => wasOff.has(d)).length)) return `${fmtDate(days[0])} – ${fmtDate(days[days.length - 1])}: ${off} OFF in ${days.length} days in a row, but the most is ${max} (${OFF_PER_WEEK} for every 7 days). Please change ${off - max} OFF to another leave type.`;
  }
  return null;
}
// Public holidays can only be booked as PH or a working shift.
function phDayTypeOk(labels, dateStr, type) {
  return type === "PH" || SHIFT_CODES.includes(type) || LEAVE_TYPES[type]?.rosterOnly || !(labels || []).some(l => l.date === dateStr && isPHLabel(l.text));
}
function phDayError(labels, entries) {
  const bad = entries.find(e => !phDayTypeOk(labels, e.date, e.type));
  return bad ? `${fmtDate(bad.date)} is a public holiday, so it can only be PH or a working shift (A/C).` : null;
}
function listDates(dates) { return `${dates.slice(0, 3).map(fmtDate).join(", ")}${dates.length > 3 ? ` and ${dates.length - 3} more` : ""}`; }
// Daily limit: once that many people have leave on a date (pending or
// approved; working shifts don't count) it takes no more.
function dayFullError(requests, settings, labels, member, entries, before) {
  const max = settings.maxSlotsPerDay;
  const own = r => r.memberId === member.id;
  const after = [...requests, ...entries.map(e => ({ ...e, memberId: member.id }))];
  // Days on which this member takes a place now but didn't before. An edit can
  // do that to a neighbouring OFF too, when the PL beside it is changed.
  const had = new Set((before || requests).filter(r => own(r) && takesPlace(r, before || requests)).map(r => r.date));
  const full = after.filter(r => own(r) && !had.has(r.date) && !isClosedDay(labels, r.date) && takesPlace(r, after) && requests.filter(x => !own(x) && x.date === r.date && takesPlace(x, requests)).length >= max).map(r => r.date).sort();
  return full.length ? `Already ${max} people on leave on: ${listDates(full)}. That day is full — no more requests.` : null;
}
// Two leave days (shifts excluded) exactly 2 days apart with nothing recorded
// for the day in between: that lone unaccounted day is what's being flagged.
function dayGapError(requests, labels, member, entries) {
  const types = new Map(requests.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  entries.forEach(e => types.set(e.date, e.type));
  const isLeave = d => types.has(d) && !SHIFT_CODES.includes(types.get(d));
  const gaps = entries.filter(e => !SHIFT_CODES.includes(e.type) && [-1, 1].some(k => isLeave(addDaysStr(e.date, 2 * k)) && !types.has(addDaysStr(e.date, k)) && !isClosedDay(labels, addDaysStr(e.date, k)))).map(e => e.date);
  return gaps.length ? `Leaves a one-day gap for this member on: ${listDates(gaps)}. Request the gap day too, or mark it as a working shift (A/C).` : null;
}
// Someone who has left keeps their history but can't be picked or booked
// after their last day. A last day in the future means they're still here.
function isActive(m, date = todayStr()) { return !m.leftOn || m.leftOn >= date; }
function leftError(member, entries) {
  return entries.some(e => !isActive(member, e.date)) ? `${member.name}'s last day is ${fmtDate(member.leftOn)}, so nothing can be booked after it.` : null;
}
// Roster rules the manager may override, with a reason. Balances, public
// holidays and double bookings aren't here: those stay firm for everyone.
function rosterProblems({ requests, members, labels, settings }, member, entries, { newLeave = entries, before = null } = {}) {
  const open = e => !isClosedDay(labels, e.date);
  return [
    ["full", dayFullError(requests, settings, labels, member, entries, before)],
    ["keyholder", keyholderClashError(requests, members, member, newLeave.filter(open))],
    ["gap", dayGapError(requests, labels, member, newLeave)],
    ["offcap", offCapError(requests, member, entries, before)],
    ["seven", sevenDayRuleError(requests, member, entries, before)],
  ].filter(([, text]) => text).map(([rule, text]) => ({ rule, text }));
}
// Checks for changing the type of one or more days of a member's leave, taken
// together so an OFF can move from one day to another in one go. Same rules as
// a new request; keyholder and gap only apply to days that go from a working
// shift to leave, and day-full to days that newly take a place. Returns { error } for something firm, or
// { problems } the manager can allow.
function checkEdits(data, updated) {
  const { requests, labels, members } = data;
  const originals = new Map(requests.map(r => [r.id, r]));
  const member = members.find(m => m.id === updated[0].memberId);
  if (!member || updated.some(u => !originals.has(u.id))) return { error: "This request no longer exists. Please close and check the calendar." };
  if (updated.some(u => originals.get(u.id).status === "rejected")) return { error: "This request was rejected. Please make a new request instead." };
  const ids = new Set(updated.map(u => u.id));
  const others = requests.filter(r => !ids.has(r.id));
  const entries = updated.map(u => ({ date: u.date, type: u.type }));
  const newLeave = updated.filter(u => SHIFT_CODES.includes(originals.get(u.id).type) && !SHIFT_CODES.includes(u.type)).map(u => ({ date: u.date, type: u.type }));
  const error = leftError(member, entries) || phDayError(labels, entries) || leaveBalanceError(others, labels, member, entries);
  if (error) return { error };
  return { problems: rosterProblems({ ...data, requests: others }, member, entries, { newLeave, before: requests }) };
}
function overrideNote(problems, reason) { return { rules: problems.map(p => p.rule), reason: reason.trim(), at: new Date().toISOString() }; }

// Everything from `from` onwards that breaks a rule, whoever booked it and
// whenever: bookings made before a rule existed are never re-checked, so this
// is where they surface. An issue counts as allowed once any booking in it
// carries the manager's override for that rule.
function rosterIssues({ requests, members, labels, settings }, from) {
  const issues = [];
  const live = requests.filter(r => r.status !== "rejected");
  const nameOf = id => members.find(m => m.id === id)?.name || "Unknown";
  const add = (rule, date, text, rs) => {
    // A month whose final roster is in has been settled; only mistakes in the
    // records themselves are worth raising.
    if (settings.rosters?.[date.slice(0, 7)] && !["double", "balance"].includes(rule)) return;
    const ok = rs.map(r => r.override).find(o => o?.rules?.includes(rule));
    issues.push({ key: `${rule}|${date}|${rs.map(r => r.id).join()}`, rule, date, text, requests: rs, allowed: ok || null });
  };
  const byDate = Map.groupBy ? Map.groupBy(live, r => r.date) : live.reduce((m, r) => m.set(r.date, [...(m.get(r.date) || []), r]), new Map());
  byDate.forEach((rs, date) => {
    if (date < from) return;
    const away = rs.filter(countsAsLeave);
    const closed = isClosedDay(labels, date);
    const placed = closed ? [] : away.filter(r => takesPlace(r, live));
    if (placed.length > settings.maxSlotsPerDay) add("full", date, `${placed.length} people off, limit ${settings.maxSlotsPerDay}: ${placed.map(r => nameOf(r.memberId)).join(", ")}`, placed);
    const keys = closed ? [] : away.filter(r => members.find(m => m.id === r.memberId)?.isKeyholder);
    if (new Set(keys.map(r => r.memberId)).size > 1) add("keyholder", date, `Keyholders off together: ${keys.map(r => nameOf(r.memberId)).join(", ")}`, keys);
    rs.filter(r => !closed && !phDayTypeOk(labels, date, r.type)).forEach(r => add("ph", date, `${nameOf(r.memberId)} has ${r.type} on a public holiday, should be PH`, [r]));
    new Set(rs.map(r => r.memberId)).forEach(id => { const mine = rs.filter(r => r.memberId === id); if (mine.length > 1) add("double", date, `${nameOf(id)} is booked twice: ${mine.map(r => r.type).join(" and ")}`, mine); });
  });
  members.forEach(m => {
    const mine = new Map(live.filter(r => r.memberId === m.id).map(r => [r.date, r]));
    if (!mine.size) return;
    const isLeave = r => r && !SHIFT_CODES.includes(r.type);
    const counted = withoutParental(new Map([...mine].map(([d, r]) => [d, r.type])));
    const runs = has => {
      const out = [];
      [...counted.keys()].sort().filter(d => has(mine.get(d))).forEach(d => { const run = out[out.length - 1]; if (run && addDaysStr(run[run.length - 1], 1) === d) run.push(d); else out.push([d]); });
      return out.filter(run => run[run.length - 1] >= from);
    };
    const span = days => (days.length > 1 ? `${fmtDate(days[0])} to ${fmtDate(days[days.length - 1])}` : fmtDate(days[0]));
    const offIn = days => days.map(d => mine.get(d)).filter(r => r.type === "OFF");
    const tooManyOff = days => offIn(days).length > maxOffFor(days.length);
    const leaveRuns = runs(isLeave).filter(tooManyOff);
    const stretches = runs(Boolean);
    [...leaveRuns, ...stretches.filter(st => tooManyOff(st) && !leaveRuns.some(run => st.includes(run[0])))]
      .forEach(days => add("offcap", days[0], `${m.name} has ${offIn(days).length} OFF in ${days.length} days (${span(days)}), most is ${maxOffFor(days.length)}`, offIn(days)));
    stretches.filter(days => offIn(days).length < minOffFor(days.length))
      .forEach(days => add("seven", days[0], `${m.name} has ${offIn(days).length} OFF in ${days.length} days (${span(days)}), needs at least ${minOffFor(days.length)}`, days.map(d => mine.get(d))));
    mine.forEach((r, d) => {
      const mid = addDaysStr(d, 1), next = mine.get(addDaysStr(d, 2));
      if (mid >= from && isLeave(r) && isLeave(next) && !mine.has(mid) && !isClosedDay(labels, mid)) add("gap", mid, `${m.name} is off the day before and the day after, with nothing entered`, [r, next]);
    });
    new Set([...mine.keys()].filter(d => d >= from).map(d => Number(d.slice(0, 4)))).forEach(y => {
      const latest = t => [...mine.values()].filter(r => r.type === t && r.date >= from && r.date.startsWith(`${y}-`)).sort((a, b) => b.date.localeCompare(a.date))[0];
      const over = (t, n) => { const r = latest(t); if (n > 0 && r) add("balance", r.date, `${m.name} has booked ${n} ${t} more than available for ${y}`, [r]); };
      over("AL", -(usesNewRules(y) ? alLeftOf(requests, m, y) : (Number(m.alBalance) || 0) - memberYearRequests(requests, m.id, "AL", y).length));
      if (usesNewRules(y)) {
        over("PH", memberPhLedger(requests, labels, m.id, y).reduce((n, x) => n + x.shortfall, 0));
        over("CCL", memberCclLedger(requests, m, y).reduce((n, x) => n + x.shortfall, 0));
      }
    });
  });
  return issues.sort((a, b) => a.date.localeCompare(b.date));
}
// ===================== Final roster =====================
// The uploaded roster decides what leave was really taken in its month. OFF
// and shifts are only read to see that leave booked there wasn't taken: they
// are never written, and OFF or shift rows already in the app are left alone.
const ROSTER_WORKING = ["A", "B", "C", "F", "OFF"];
// Codes the manager wants skipped: never recorded, and whatever is booked that
// day stays (so AL booked on a sick day is still used). RO bookings already in
// the app are left alone too, unless the roster has another leave that day.
const ROSTER_IGNORED = ["SL", "HL", "CPL", "ML", "MRL", "BT", "RO"];
const nameWords = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const nameKey = s => nameWords(s).sort().join(" ");
// Who each roster name is: the match saved last time, the same name, or the
// only person whose name in the app is part of it ("Rao" in "Jay Rao").
// Returns Map(roster name -> { id, sure }); names it can't place are left out.
function matchRosterNames(names, members) {
  const found = new Map(), taken = new Set();
  const claim = (name, m, sure) => { found.set(name, { id: m.id, sure }); taken.add(m.id); };
  for (const test of [(n, m) => m.rosterName && nameKey(m.rosterName) === nameKey(n), (n, m) => nameKey(m.name) === nameKey(n)]) {
    names.forEach(n => { const hits = members.filter(m => !taken.has(m.id) && test(n, m)); if (!found.has(n) && hits.length === 1) claim(n, hits[0], true); });
  }
  const within = (a, b) => a.length > 0 && a.every(w => b.includes(w));
  const loose = (n, m) => within(nameWords(m.name), nameWords(n)) || within(nameWords(n), nameWords(m.name));
  const left = names.filter(n => !found.has(n)), free = members.filter(m => !taken.has(m.id));
  left.forEach(n => {
    const hits = free.filter(m => loose(n, m));
    if (hits.length === 1 && left.filter(x => loose(x, hits[0])).length === 1) claim(n, hits[0], false);
  });
  return found;
}
// Compares one month of the roster with the bookings. `links` maps roster name
// to member id. Each change: bookings to drop, and the type to record if any.
function rosterPlan(requests, month, links) {
  const changes = [], blanks = [], unknown = [], ignored = [];
  const booked = new Map();
  requests.forEach(r => { if (r.status !== "rejected") { const k = `${r.memberId}|${r.date}`; booked.set(k, [...(booked.get(k) || []), r]); } });
  month.people.forEach(p => {
    const memberId = links.get(p.name);
    if (!memberId) return;
    p.days.forEach(([date, raw]) => {
      const code = /^PH(?![A-Z])/.test(raw) ? "PH" : raw;
      const have = booked.get(`${memberId}|${date}`) || [];
      const at = { memberId, date };
      if (!code) { blanks.push(at); return; }
      if (ROSTER_WORKING.includes(code)) {
        const drop = have.filter(r => !["OFF", "RO"].includes(r.type) && !SHIFT_CODES.includes(r.type));
        if (drop.length) changes.push({ ...at, from: drop, to: null, code });
        return;
      }
      if (ROSTER_IGNORED.includes(code)) {
        // Worth a look when it leaves a balance day used.
        const kept = have.find(r => !["OFF", "RO"].includes(r.type) && !SHIFT_CODES.includes(r.type));
        if (kept) ignored.push({ ...at, code, type: kept.type });
        return;
      }
      if (!LEAVE_TYPES[code]) { unknown.push({ ...at, code }); return; }
      if (have.length === 1 && have[0].type === code && isApproved(have[0])) return;
      changes.push({ ...at, from: have, to: code, code });
    });
  });
  return { changes, blanks, unknown, ignored };
}
// The bookings after a plan, and what it takes to put them back.
function applyRosterPlan(requests, changes) {
  const drop = new Set(), put = [], before = [], added = [];
  const at = new Date().toISOString();
  changes.forEach(c => {
    c.from.forEach(r => { drop.add(r.id); before.push(r); });
    if (!c.to) return;
    // Keep the original booking where there is one, so its reason stays.
    const base = c.from.find(r => r.type === c.to) || c.from[0];
    const row = base
      ? { ...base, type: c.to, status: "approved", pendingReason: undefined, fromRoster: at }
      : { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, memberId: c.memberId, date: c.date, type: c.to, reason: "", status: "approved", createdAt: at, fromRoster: at };
    put.push(row); if (!base) added.push(row.id);
  });
  return { requests: [...requests.filter(r => !drop.has(r.id)), ...put], put, before, added };
}
function undoRosterRows(requests, { before, added }, members) {
  const out = new Set([...added, ...before.map(r => r.id)]), ids = new Set(members.map(m => m.id));
  return [...requests.filter(r => !out.has(r.id)), ...before.filter(r => ids.has(r.memberId))];
}
// Entitlement from the roster file replaces the app's total for that year.
// A hand-kept "Actual" would hold the balance down, so it is cleared.
function withAlEntitlement(m, year, days) {
  const alActuals = { ...(m.alActuals || {}) }; delete alActuals[year];
  return { ...m, alEntitlements: { ...(m.alEntitlements || {}), [year]: days }, alActuals };
}
// Balances that are below zero, in words.
function overBalances(m, requests, labels, year) {
  const out = [], al = alLeftOf(requests, m, year);
  if (al < 0) out.push(`${-al} AL more than available`);
  if (usesNewRules(year)) {
    const short = ledger => ledger.reduce((n, x) => n + x.shortfall, 0);
    const ph = short(memberPhLedger(requests, labels, m.id, year)), ccl = short(memberCclLedger(requests, m, year));
    if (ph) out.push(`${ph} PH more than earned by then`);
    if (ccl) out.push(`${ccl} CCL more than earned by then`);
  }
  PARENTAL_KEYS.forEach(t => { const n = parentalTaken(requests, m.id, t) - parentalTotal(m, t); if (n > 0) out.push(`${n} ${t} more than available`); });
  return out;
}

// Status after an edit: staff switching a day to RO need the manager's OK;
// switching a pending RO to another type drops that hold.
function settleEdit(original, updated, managerAuthed) {
  if (!managerAuthed && updated.type === "RO" && original.type !== "RO") return { ...updated, status: "pending", pendingReason: "ro" };
  if (updated.type !== "RO" && updated.status === "pending" && updated.pendingReason === "ro") return { ...updated, status: "approved", pendingReason: undefined };
  return updated;
}
function applyEdits(updateRequests, updated, managerAuthed) {
  const byId = new Map(updated.map(u => [u.id, u]));
  if (byId.size) updateRequests(rs => rs.map(r => byId.has(r.id) ? settleEdit(r, byId.get(r.id), managerAuthed) : r));
}
// One-time code the manager hands to a staff member, who then picks their own.
function starterCode() { return String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)); }
// Error message if `entries` ({date, type}) would use more AL, PH or CCL than
// `member` has, else null. Balances are per year of the entry; pending
// requests count as used. `requests` must not already contain the entries.
function leaveBalanceError(requests, labels, member, entries) {
  const days = n => `${n} day${n !== 1 ? "s" : ""}`;
  // PL and SPL: only members with an entitlement, only inside their window,
  // never over the (not yearly) total.
  for (const t of PARENTAL_KEYS) {
    const es = entries.filter(e => e.type === t);
    if (!es.length) continue;
    if (!parentalTotal(member, t)) return `${member.name || "This member"} has no ${t} entitlement.`;
    const { gplStart, gplEnd } = member;
    const outside = es.filter(e => (gplStart && e.date < gplStart) || (gplEnd && e.date > gplEnd));
    if (outside.length) return `${t} can only be taken${gplStart ? ` from ${fmtDate(gplStart)}` : ""}${gplEnd ? ` until ${fmtDate(gplEnd)}` : ""}. Not allowed on: ${listDates(outside.map(e => e.date))}.`;
    const left = parentalTotal(member, t) - parentalTaken(requests, member.id, t);
    if (es.length > left) return `Not enough ${t}: ${days(Math.max(left, 0))} left, ${es.length} requested.`;
  }
  const years = [...new Set(entries.map(e => Number(e.date.slice(0, 4))))];
  for (const y of years) {
    const es = entries.filter(e => e.date.startsWith(`${y}-`));
    const want = t => es.filter(e => e.type === t).length;
    const used = t => memberYearRequests(requests, member.id, t, y).length;
    const check = (t, left) => (want(t) > left ? `Not enough ${t} for ${y}: ${days(Math.max(left, 0))} left, ${want(t)} requested.` : null);
    const err = usesNewRules(y)
      ? check("AL", alLeftOf(requests, member, y))
      : check("CCL", (Number(member.cclBalance) || 0) - used("CCL")) || check("AL", (Number(member.alBalance) || 0) - used("AL")) || check("PH", (Number(member.phBalance) || 0) - used("PH"));
    if (err) return err;
    if (usesNewRules(y)) {
      // PH and CCL are earned month by month: check each month's balance.
      const ledgers = { PH: extra => memberPhLedger(requests, labels, member.id, y, extra), CCL: extra => memberCclLedger(requests, member, y, extra) };
      for (const [t, ledgerOf] of Object.entries(ledgers)) {
        const newDates = es.filter(e => e.type === t).map(e => e.date);
        if (!newDates.length) continue;
        const before = ledgerOf([]);
        const after = ledgerOf(newDates);
        const bad = shortfallIntroduced(before, after);
        if (!bad.length) continue;
        const r = after[bad[0]];
        const excess = after.reduce((s, x) => s + x.shortfall, 0) - before.reduce((s, x) => s + x.shortfall, 0);
        return `Not enough ${t}: only ${r.available} ${t} available in ${MONTH_NAMES[bad[0]]} ${y}, but ${r.used} ${t} day${r.used !== 1 ? "s" : ""} planned.${t === "CCL" ? " CCL is earned through the year and can't be taken in advance." : ""} Please change ${excess} ${t} day${excess !== 1 ? "s" : ""} to another leave type.`;
      }
      continue;
    }
    const phNew = es.filter(e => e.type === "PH").map(e => e.date);
    if (phNew.length) {
      // Before 2027: at most 2 PH a month.
      const inMonth = ym => memberYearRequests(requests, member.id, "PH", y).filter(r => r.date.startsWith(ym)).length + phNew.filter(d => d.startsWith(ym)).length;
      const over = phNew.map(d => d.slice(0, 7)).find(ym => inMonth(ym) > 2);
      if (over) return `PH limit exceeded for ${over}: max 2 a month.`;
    }
  }
  return null;
}

function ConfirmButton({ onConfirm, label, className = "", confirmLabel = "Yes, confirm", disabled = false, danger = true }) {
  const [c, setC] = useState(false);
  if (c) return (
    <span className="inline-flex items-center gap-1" style={{ animation: "viewIn 100ms cubic-bezier(0.16, 1, 0.3, 1) both" }}>
      <button onClick={() => { onConfirm(); setC(false); }} className={`btn btn-sm ${danger ? "btn-alert" : "btn-primary"}`}>{confirmLabel}</button>
      <button onClick={() => setC(false)} className="btn btn-secondary btn-sm">Cancel</button>
    </span>
  );
  return <button onClick={() => setC(true)} disabled={disabled} className={`${className}${disabled ? " opacity-40 cursor-not-allowed" : ""}`}>{label}</button>;
}

// Reject with an optional reason, captured inline before committing
function RejectButton({ onReject, label = "Reject", className = "", disabled = false }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (open) return (
    <span className="inline-flex items-center gap-1.5 flex-wrap" style={{ animation: "viewIn 100ms cubic-bezier(0.16, 1, 0.3, 1) both" }}>
      <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason (optional)" maxLength={120} autoFocus className="text-xs border border-slate-200 rounded-sm px-2 py-1.5 w-56 focus:outline-none focus:ring-2 focus:ring-hunter-200" />
      {["Coverage needed", "Blackout period", "Overlaps keyholder"].map(qp => (
        <button key={qp} onClick={() => setReason(qp)} className="text-[11px] px-2 py-1 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50">{qp}</button>
      ))}
      <button onClick={() => { onReject(reason.trim()); setOpen(false); setReason(""); }} className="btn btn-alert btn-sm">Reject</button>
      <button onClick={() => { setOpen(false); setReason(""); }} className="btn btn-secondary btn-sm">Cancel</button>
    </span>
  );
  return <button onClick={() => setOpen(true)} disabled={disabled} className={`${className}${disabled ? " opacity-40 cursor-not-allowed" : ""}`}>{label}</button>;
}

// Shown to the manager when a booking breaks a roster rule.
function OverrideBox({ problems, busy, onAllow }) {
  const [why, setWhy] = useState("");
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [problems]);
  return (
    <div ref={ref} role="alert" className="border border-amber-300 bg-amber-50 rounded-sm p-3 space-y-2">
      <div className="text-sm font-semibold text-amber-900 flex items-center gap-1.5"><AlertTriangle size={15} className="shrink-0" />This breaks {problems.length === 1 ? "a rule" : `${problems.length} rules`}</div>
      <ul className="text-sm text-slate-800 space-y-1 list-disc pl-5">{problems.map(p => <li key={p.rule}>{p.text}</li>)}</ul>
      <label className="block text-xs font-medium text-slate-700">Why are you allowing it?
        <input value={why} onChange={e => setWhy(e.target.value)} maxLength={120} placeholder="e.g. family emergency" className="w-full mt-1 border border-slate-300 rounded-sm px-3 py-2 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-hunter-200" /></label>
      <button type="button" onClick={() => onAllow(why)} disabled={busy || !why.trim()} className="btn btn-primary w-full">{busy ? "Checking…" : "Book anyway"}</button>
    </div>
  );
}

function useEscape(onClose) {
  useEffect(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
}

// Used only when the database loads fine but holds no password yet; the
// Manager page then asks for a new one until it's changed.
const FIRST_LOGIN_PASSWORD = "manager123";
function managerPasswordOf(settings) { return settings.managerPassword || FIRST_LOGIN_PASSWORD; }
const REFRESH_MS = 60000;
const OFFLINE_ERROR = "Couldn't check the latest calendar. Please check your connection and try again.";

// ===================== Main App =====================
export default function App() {
  const [members, setMembers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [labels, setLabels] = useState([]);
  const [lockedRanges, setLockedRanges] = useState([]);
  const [settings, setSettings] = useState({ maxSlotsPerDay: 3 });
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [view, setView] = useState("calendar");
  const [baseMonth, setBaseMonth] = useState(firstUnlockedMonth());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestDefaultDate, setRequestDefaultDate] = useState(null);
  const [managerAuthed, setManagerAuthedRaw] = useState(() => sessionStorage.getItem("lp_mgr") === "1");
  function setManagerAuthed(v) { setManagerAuthedRaw(v); if (v) sessionStorage.setItem("lp_mgr", "1"); else sessionStorage.removeItem("lp_mgr"); }
  const [me, setMe] = useState(() => localStorage.getItem("lp_me") || null);
  const [showWhoAmI, setShowWhoAmI] = useState(false);
  const whoAmIThen = useRef(null);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");
  const [toast, setToast] = useState(null);
  const [toastExiting, setToastExiting] = useState(false);
  const toastTimer = useRef(null);
  const toastExitTimer = useRef(null);
  function showToast(msg, onUndo = null) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (toastExitTimer.current) clearTimeout(toastExitTimer.current);
    setToastExiting(false);
    setToast({ msg, onUndo });
    const duration = onUndo ? 5000 : 3000;
    toastExitTimer.current = setTimeout(() => setToastExiting(true), duration - 200);
    toastTimer.current = setTimeout(() => setToast(null), duration);
  }

  // Always the newest data on this device. Every change is applied to this
  // rather than to whatever a screen rendered earlier, so two quick actions
  // (or an action and a background refresh) can't overwrite each other.
  const dataRef = useRef({ members: [], requests: [], labels: [], lockedRanges: [], settings: { maxSlotsPerDay: 3 } });
  function put(key, setter, value) { dataRef.current = { ...dataRef.current, [key]: value }; setter(value); }

  // Fetch the latest from the database. Returns it, or null if that failed.
  const refresh = useCallback(async () => {
    const byOrder = rows => [...rows].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const take = (key, setter, map = x => x) => rows => { const v = map(rows); if (!same(v, dataRef.current[key])) put(key, setter, v); };
    const results = await Promise.allSettled([
      loadTable("leave_members").then(take("members", setMembers, byOrder)),
      loadTable("leave_requests").then(take("requests", setRequests, withParentalTypes)),
      loadTable("leave_labels").then(take("labels", setLabels)),
      loadTable("leave_locked_ranges").then(take("lockedRanges", setLockedRanges)),
      loadSettings().then(take("settings", setSettings, v => ({ maxSlotsPerDay: 3, ...v }))),
    ]);
    const failed = results.filter(r => r.status === "rejected");
    failed.forEach(r => console.error(r.reason));
    return failed.length ? null : dataRef.current;
  }, []);

  // Keep an open screen up to date: every minute, and on coming back to it.
  useEffect(() => {
    if (!loaded) return;
    const tick = () => { if (document.visibilityState === "visible") refresh(); };
    const timer = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); window.removeEventListener("online", tick); };
  }, [loaded, refresh]);

  // Each updater takes a function (latest list => new list) and resolves to
  // whether the change reached the database.
  function saveFail(e) { console.error(e); showToast("Couldn't save yet — check your connection. It will retry by itself."); return false; }
  function change(key, table, setter, fn) {
    const before = dataRef.current[key];
    const after = fn(before);
    put(key, setter, after);
    return saveChanges(table, before, after).then(() => true, saveFail);
  }
  function updateMembers(fn) { return change("members", "leave_members", setMembers, fn); }
  function updateRequests(fn) { return change("requests", "leave_requests", setRequests, fn); }
  function updateLabels(fn) { return change("labels", "leave_labels", setLabels, fn); }
  function updateLockedRanges(fn) { return change("lockedRanges", "leave_locked_ranges", setLockedRanges, fn); }
  function updateSettings(patch) {
    const next = { ...dataRef.current.settings, ...patch };
    put("settings", setSettings, next);
    saveSettings(next).catch(e => { console.error(e); showToast("Couldn't save the setting — check your connection and try again."); });
  }
  // Save a new booking. If it can't be saved it is taken back, so nobody is
  // told a day is theirs when it isn't.
  async function addBooking(entries) {
    const ids = new Set(entries.map(e => e.id));
    if (!await updateRequests(rs => [...rs, ...entries])) {
      discardChanges("leave_requests", ids);
      put("requests", setRequests, dataRef.current.requests.filter(r => !ids.has(r.id)));
      return false;
    }
    setShowRequestModal(false); setRequestDefaultDate(null); showToast("Leave request submitted");
    return true;
  }

  async function firstLoad() {
    const data = await refresh();
    if (!data) { setLoadError(true); return; }
    setLoadError(false);
    if (data.members.some(m => m.order == null)) updateMembers(ms => ms.map((m, i) => ({ ...m, order: i })));
    setLoaded(true);
  }
  useEffect(() => { firstLoad(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const currentYear = new Date().getFullYear();
  // The year staff are planning: the first month still open for requests
  // (in December that's already next year).
  const planYear = firstUnlockedMonth().year;
  const lockedSet = useMemo(() => buildLockedSet(lockedRanges), [lockedRanges]);

  function alUsed(memberId, year = currentYear) {
    return requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(year)) && isApproved(r)).length;
  }
  function phUsed(memberId, year = currentYear) {
    return requests.filter(r => r.memberId === memberId && r.type === "PH" && r.date.startsWith(String(year)) && isApproved(r)).length;
  }
  function cclUsed(memberId, year = currentYear) {
    return requests.filter(r => r.memberId === memberId && r.type === "CCL" && r.date.startsWith(String(year)) && isApproved(r)).length;
  }

  const months = [];
  for (let i = 0; i < NUM_MONTHS; i++) {
    let m = baseMonth.month + i, y = baseMonth.year;
    while (m > 11) { m -= 12; y += 1; }
    months.push({ year: y, month: m });
  }
  function shiftMonths(delta) {
    let m = baseMonth.month + delta, y = baseMonth.year;
    while (m > 11) { m -= 12; y += 1; }
    while (m < 0) { m += 12; y -= 1; }
    setBaseMonth({ year: y, month: m });
  }

  const pendingApprovals = requests.filter(r => r.status === "pending").length;
  const totalAlerts = pendingApprovals;
  
  const onDayClick = useCallback(d => setSelectedDay(d), []);
  const activeMembers = useMemo(() => members.filter(m => isActive(m)), [members]);
  const meMember = me ? activeMembers.find(m => m.id === me) : null;
  // Clear a stale device identity (member was removed)
  useEffect(() => {
    if (loaded && me && members.length > 0 && !activeMembers.find(m => m.id === me)) { setMe(null); localStorage.removeItem("lp_me"); }
  }, [loaded, members, activeMembers, me]);
  // First launch on this device: ask who you are
  useEffect(() => {
    if (loaded && members.length > 0 && !localStorage.getItem("lp_me")) setShowWhoAmI(true);
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  function pickMe(id) {
    setMe(id); localStorage.setItem("lp_me", id); setShowWhoAmI(false);
    if (whoAmIThen.current === "request") setShowRequestModal(true);
    whoAmIThen.current = null;
  }
  function switchUser(then = null) {
    whoAmIThen.current = then; setShowRequestModal(false); setShowWhoAmI(true);
  }

  function startRequest(dateStr) {
    const bm = baseMonth;
    const d = dateStr || (isMonthLocked(bm.year, bm.month) ? firstUnlockedMonthStr() : `${bm.year}-${pad(bm.month + 1)}-01`);
    setRequestDefaultDate(d); setSelectedDay(null); setSelectedMemberId(null);
    if (!managerAuthed && !meMember) { whoAmIThen.current = "request"; setShowWhoAmI(true); return; }
    setShowRequestModal(true);
  }

  // The real header needs no data, so it renders immediately — only the
  // body below it is skeletoned. This avoids a full-screen swap (and the
  // layout jump that comes with it) once data arrives.
  if (!loaded) return (
    <div className="min-h-screen bg-hunter-50 text-hunter-900 p-3 sm:p-5" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
      <div className="max-w-7xl mx-auto">
        <header className="bg-hunter-600 rounded-sm px-3 pt-2.5 sm:px-5 sm:py-3 mb-3 sm:mb-5 shadow-sm">
          <div className="flex items-center gap-3 text-white">
            <BeachCalendarLogo size={36} className="text-white shrink-0" />
            <div>
              <h1 className="display text-lg sm:text-[22px] font-medium leading-none">Team Leave Planner</h1>
              <p className="hidden sm:block text-xs text-hunter-300 mt-1">Plan, request and manage team time off</p>
            </div>
          </div>
        </header>
        {loadError ? (
          <div role="alert" className="bg-white rounded-sm border border-slate-200 shadow-sm p-8 text-center">
            <CloudWarningIcon size={24} className="mx-auto mb-2 text-red-500" />
            <div className="font-semibold text-slate-800">Couldn't load the leave calendar</div>
            <p className="text-sm text-slate-600 mt-1 mb-4">Nothing is lost. Check your connection and try again.</p>
            <button onClick={() => { setLoadError(false); firstLoad(); }} className="btn btn-primary">Try again</button>
          </div>
        ) : <CalendarSkeleton />}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-hunter-50 text-hunter-900 p-3 sm:p-5" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:text-hunter-900 focus:rounded-sm focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg">Skip to content</a>
      <div className="max-w-7xl mx-auto">
        <header className="bg-hunter-600 rounded-sm px-3 pt-2.5 sm:px-5 sm:py-3 mb-3 sm:mb-5 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-x-3 gap-y-2">
            <div className="flex items-center gap-3 text-white">
              <BeachCalendarLogo size={36} className="text-white shrink-0" />
              <div>
                <h1 className="display text-lg sm:text-[22px] font-medium leading-none">Team Leave Planner</h1>
                <p className="hidden sm:block text-xs text-hunter-300 mt-1">Plan, request and manage team time off</p>
              </div>
            </div>
            <nav aria-label="Main" className="grid grid-cols-3 w-full sm:w-auto sm:flex gap-1 sm:gap-2">
              <button onClick={() => setView("calendar")} className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] text-[15px] font-medium border-b-[3px] transition-colors ${view === "calendar" ? "text-white border-gold" : "text-hunter-200 border-transparent hover:text-white"}`} aria-current={view === "calendar" ? "page" : undefined}><CalendarDuotoneIcon size={15} className="hidden sm:block shrink-0" /> Calendar</button>
              <button onClick={() => setView("manager")} className={`relative flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] text-[15px] font-medium border-b-[3px] transition-colors ${view === "manager" ? "text-white border-gold" : "text-hunter-200 border-transparent hover:text-white"}`} aria-current={view === "manager" ? "page" : undefined}>
                <TelegramLogoIcon size={15} className="hidden sm:block shrink-0" /> Manager
                {totalAlerts > 0 && <span key={totalAlerts} className="absolute -top-1 -right-1 bg-red-600 text-white text-[11px] font-semibold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center shadow animate-badge">{totalAlerts}</span>}
              </button>
              <button onClick={() => setShowRules(true)} aria-haspopup="dialog" className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] text-[15px] font-medium border-b-[3px] border-transparent transition-colors text-hunter-200 hover:text-white"><BookOpen size={15} className="hidden sm:block shrink-0" /> Rules</button>
            </nav>
          </div>
        </header>

        <main id="main-content">
          {view === "calendar" && <div key="calendar" style={{ animation: "viewIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both" }}><CalendarView months={months} shiftMonths={shiftMonths} requests={requests} members={members} settings={settings} labels={labels} lockedSet={lockedSet} onDayClick={onDayClick} meMember={meMember} onRequestLeave={startRequest} onSwitchUser={() => switchUser()} planYear={planYear} /></div>}
          {view === "manager" && <div key="manager" style={{ animation: "viewIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both" }}><ManagerView members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} labels={labels} updateLabels={updateLabels} lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} settings={settings} updateSettings={updateSettings} authed={managerAuthed} setAuthed={setManagerAuthed} pwInput={pwInput} setPwInput={setPwInput} pwError={pwError} setPwError={setPwError} cclUsed={cclUsed} planYear={planYear} pendingApprovals={pendingApprovals} refresh={refresh} onOpenDay={onDayClick} showToast={showToast} /></div>}
        </main>
      </div>

      {selectedDay && <DayModal dateStr={selectedDay} requests={requests} members={members} labels={labels} settings={settings} updateRequests={updateRequests} updateMembers={updateMembers} lockedSet={lockedSet} lockedRanges={lockedRanges} onClose={() => { setSelectedDay(null); setSelectedMemberId(null); }} onSelectMember={id => setSelectedMemberId(id)} selectedMemberId={selectedMemberId} alUsed={alUsed} phUsed={phUsed} cclUsed={cclUsed} allRequests={requests} currentYear={currentYear} onRequestLeave={startRequest} managerAuthed={managerAuthed} me={meMember} refresh={refresh} showToast={showToast} />}
      {showRequestModal && <RequestModal members={activeMembers} updateMembers={updateMembers} requests={requests} labels={labels} settings={settings} lockedSet={lockedSet} managerAuthed={managerAuthed} me={meMember} onSwitchUser={() => switchUser("request")} onClose={() => { setShowRequestModal(false); setRequestDefaultDate(null); }} refresh={refresh} onShowRules={() => setShowRules(true)} onSubmit={addBooking} defaultDate={requestDefaultDate} />}
      {showRules && <RuleBook settings={settings} rules={{ phDays: phDaysEarned(labels, planYear), LOCK_DAY, PH_MAX_HELD, AL_H1_TARGET, DEFAULT_AL_ENTITLEMENT, OFF_PER_WEEK }} onClose={() => setShowRules(false)} />}
      {showWhoAmI && <WhoAmIModal members={activeMembers} updateMembers={updateMembers} onPick={pickMe} onClose={() => { setShowWhoAmI(false); whoAmIThen.current = null; }} current={me} />}

      {toast && <div className={`reduced-motion-fade fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-sm px-4 py-2.5 rounded-sm shadow-lg z-[70] flex items-center gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${toastExiting ? "opacity-0 translate-y-1" : "opacity-100 translate-y-0 motion-safe:animate-[fadeIn_200ms_ease-out]"}`}>
        <span>{toast.msg}</span>
        {toast.onUndo && <button onClick={() => { toast.onUndo(); setToast(null); }} className="font-semibold text-hunter-300 hover:text-white underline underline-offset-2 flex items-center gap-1"><ArrowCounterClockwise size={13} />Undo</button>}
      </div>}
    </div>
  );
}

// A muted pulsing block — the one shape this skeleton needs, sized per use.
function SkeletonBlock({ className = "" }) {
  return <div className={`bg-slate-200/70 rounded-sm animate-pulse ${className}`} />;
}

// Mirrors the calendar view's real proportions (toolbar, requests card, two
// month grids, legend, balance summary) so nothing jumps when data lands —
// a shape-preview instead of a blank screen or a generic spinner.
function CalendarSkeleton() {
  return (
    <div>
      <div className="mb-3 bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100">
          <SkeletonBlock className="h-3 w-40" />
        </div>
        <div className="p-4 space-y-2.5">
          <SkeletonBlock className="h-3 w-full" />
          <SkeletonBlock className="h-3 w-5/6" />
          <SkeletonBlock className="h-3 w-2/3" />
        </div>
      </div>
      <SkeletonBlock className="h-11 w-full mb-3" />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {[0, 1].map(i => (
          <div key={i} className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-3 bg-slate-100"><SkeletonBlock className="h-4 w-24" /></div>
            <div className="grid grid-cols-7 gap-px p-2">
              {Array.from({ length: 28 }).map((_, c) => <SkeletonBlock key={c} className="h-10 w-full" />)}
            </div>
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-16 w-full mt-4" />
      <SkeletonBlock className="h-40 w-full mt-4" />
    </div>
  );
}

// ===================== Your Requests (manual, user-paced status strip) =====================
// No autoplay: motion here is a direct response to a click (prev/next/dot),
// never an ambient timer — that's the fix for the carousel losing a reader's
// place mid-scan, and it matches the app's "quiet until needed" motion rule.
const REQUESTS_SHOWN = 4;

// The signed-in person's own balance and upcoming leave. Everyone else's
// balances are in Manager > Team only.
// Back-to-back days with the same status are one entry: "15 to 24 Mar, 10 days".
function groupTrips(rows) {
  const out = [];
  rows.forEach(r => {
    const last = out[out.length - 1], shift = SHIFT_CODES.includes(r.type);
    if (last && last.status === r.status && last.shift === shift && last.rejectReason === r.rejectReason && addDaysStr(last.end, 1) === r.date) {
      last.end = r.date; last.days++; last.types.set(r.type, (last.types.get(r.type) || 0) + 1);
    } else out.push({ id: r.id, status: r.status, rejectReason: r.rejectReason, shift, start: r.date, end: r.date, days: 1, types: new Map([[r.type, 1]]) });
  });
  return out;
}
function YourCard({ meMember, requests, labels, planYear, onSwitchUser }) {
  const [showAll, setShowAll] = useState(false);
  const today = todayStr();
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
  const mine = requests
    .filter(r => r.memberId === meMember.id && (r.date >= today || (r.status === "rejected" && r.rejectedAt && new Date(r.rejectedAt) >= cutoff)))
    .sort((a, b) => a.date.localeCompare(b.date));
  const trips = groupTrips(mine);
  const shown = showAll ? trips : trips.slice(0, REQUESTS_SHOWN);
  const b = memberBalances(meMember, requests, labels, planYear);
  const flags = balanceFlags(b);
  const stats = [
    { type: "AL", n: b.alLeft, note: `left of ${b.alTotal}` },
    { type: "PH", n: Math.max(b.ph, 0), note: `for ${b.month.slice(0, 3)}` },
    b.hasCcl && { type: "CCL", n: b.ccl, note: `for ${b.month.slice(0, 3)}` },
    ...(b.parental?.types || []).map(t => ({ type: t.type, n: t.left, note: `left of ${t.total}` })),
  ].filter(Boolean);
  return (
    <section aria-label={`${meMember.name}'s leave`} className="bg-white rounded-sm border border-slate-200 shadow-sm">
      <div className="px-4 pt-2.5 flex items-center justify-between gap-3">
        <h2 className="display text-xl font-medium text-hunter-700 truncate">{meMember.name} <span className="text-slate-500">{planYear}</span></h2>
        <button onClick={onSwitchUser} className="btn-link shrink-0"><UserSwitch size={14} />Not you?</button>
      </div>
      <div className="lg:grid lg:grid-cols-[auto_1fr] lg:divide-x divide-slate-200 lg:pb-2">
        <div className="px-4 py-3">
          <div className="flex gap-x-7 gap-y-3 flex-wrap">
            {stats.map(x => (
              <div key={x.type} className="flex items-center gap-2.5" title={LEAVE_TYPES[x.type].full}>
                <span className="display text-[34px] leading-none font-medium text-slate-900">{x.n}</span>
                <span className="text-xs leading-tight text-slate-600"><span className="block mb-0.5 text-[13px] font-bold" style={{ color: LEAVE_TYPES[x.type].ink }}>{x.type}</span>{x.note}</span>
              </div>
            ))}
          </div>
          {flags.length > 0 && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{flags.map(f => <Flag key={f.text} {...f} />)}</div>}
        </div>
        <div className="px-4 py-3 border-t lg:border-t-0 border-slate-100">
          {mine.length === 0 ? <p className="text-sm text-slate-600">No upcoming leave.</p> : (
            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-2.5">
              {shown.map(t => (
                <li key={t.id} className="flex items-center gap-x-3 text-sm min-w-0">
                  <span className="w-[116px] shrink-0 tabular-nums font-medium text-slate-900">{t.days === 1 ? `${DAY_NAMES[(parseDateStr(t.start).getDay() + 6) % 7]} ${fmtDate(t.start)}` : t.start.slice(0, 7) === t.end.slice(0, 7) ? `${Number(t.start.slice(8))} to ${fmtDate(t.end)}` : `${fmtDate(t.start)} to ${fmtDate(t.end)}`}</span>
                  <span className="flex flex-wrap gap-1 flex-1 lg:flex-none min-w-0">{[...t.types].map(([type, n]) => <TypeChip key={type} type={type}>{t.days > 1 ? ` ${n}` : ""}</TypeChip>)}</span>
                  {t.status === "pending" && <span className="text-xs text-slate-600 flex items-center gap-1 shrink-0"><Clock size={14} />Waiting</span>}
                  {t.status === "rejected" && <span className="text-xs text-red-700 truncate">Rejected{t.rejectReason ? `: ${t.rejectReason}` : ""}</span>}
                  {t.status !== "pending" && t.status !== "rejected" && <span className="text-xs text-hunter-500 flex items-center gap-1 shrink-0"><CheckCircle2 size={14} />Approved</span>}
                </li>
              ))}
            </ul>
          )}
          {trips.length > REQUESTS_SHOWN && <button onClick={() => setShowAll(v => !v)} aria-expanded={showAll} className="btn-link mt-1">{showAll ? "Show fewer" : `Show all ${trips.length}`}</button>}
        </div>
      </div>
    </section>
  );
}
function Flag({ bad, text }) {
  return <span className={`text-xs font-medium flex items-center gap-1 ${bad ? "text-red-700" : "text-amber-800"}`}><AlertTriangle size={13} className="shrink-0" />{text}</span>;
}

// ===================== Calendar =====================
function CalendarView({ months, shiftMonths, requests, members, settings, labels, lockedSet, onDayClick, meMember, onRequestLeave, onSwitchUser, planYear }) {
  // Mobile: track which of the NUM_MONTHS to show (0 or 1)
  const [mobileIdx, setMobileIdx] = useState(0);
  const [swipeHintVisible, setSwipeHintVisible] = useState(() => !localStorage.getItem("lp_swiped"));
  const touchStartX = useRef(null);

  function handleTouchStart(e) { touchStartX.current = e.touches[0].clientX; }
  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    if (swipeHintVisible) { localStorage.setItem("lp_swiped", "1"); setSwipeHintVisible(false); }
    if (dx < 0) {
      if (mobileIdx < NUM_MONTHS - 1) setMobileIdx(mobileIdx + 1);
      else { shiftMonths(NUM_MONTHS); setMobileIdx(0); }
    } else {
      if (mobileIdx > 0) setMobileIdx(mobileIdx - 1);
      else { shiftMonths(-NUM_MONTHS); setMobileIdx(NUM_MONTHS - 1); }
    }
  }

  // Index requests + labels by date once, so the ~84 calendar cells don't each
  // scan the whole array on every render (toast auto-clear alone re-renders often).
  const requestsByDate = useMemo(() => {
    const map = new Map();
    for (const r of requests) { const a = map.get(r.date); if (a) a.push(r); else map.set(r.date, [r]); }
    return map;
  }, [requests]);
  const closedDays = useMemo(() => new Set([...phKinds(labels)].filter(([, k]) => k === "closed").map(([d]) => d)), [labels]);
  const labelsByDate = useMemo(() => {
    const map = new Map();
    for (const l of labels) { const a = map.get(l.date); if (a) a.push(l); else map.set(l.date, [l]); }
    return map;
  }, [labels]);

  const prevMonth = () => { if (mobileIdx > 0) setMobileIdx(mobileIdx - 1); else { shiftMonths(-NUM_MONTHS); setMobileIdx(NUM_MONTHS - 1); } };
  const nextMonth = () => { if (mobileIdx < NUM_MONTHS - 1) setMobileIdx(mobileIdx + 1); else { shiftMonths(NUM_MONTHS); setMobileIdx(0); } };
  const shownMonth = months[mobileIdx];
  const cellProps = { requests, requestsByDate, members, settings, labelsByDate, closedDays, lockedSet, onDayClick };

  // On a phone the calendar comes first and the person's own card after it;
  // from lg up the card sits on top, where it no longer pushes the grid away.
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {meMember && <div key={meMember.id} className="order-2 lg:order-none"><YourCard meMember={meMember} requests={requests} labels={labels} planYear={planYear} onSwitchUser={onSwitchUser} /></div>}

      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftMonths(-NUM_MONTHS)} className="btn btn-secondary"><ChevronLeft size={15} /> Previous</button>
          <button onClick={() => { const n = new Date(); shiftMonths((n.getFullYear() * 12 + n.getMonth()) - (months[0].year * 12 + months[0].month)); }} className="btn btn-secondary">Today</button>
          <button onClick={() => shiftMonths(NUM_MONTHS)} className="btn btn-secondary">Next <ChevronRight size={15} /></button>
        </div>
        <button onClick={() => onRequestLeave()} className="btn btn-primary"><Plus size={16} /> Request leave</button>
      </div>

      {/* Phone and tablet: one month, swipeable, edge to edge on a phone. The
          month bar stays in view while scrolling so Request is always at hand. */}
      <div className="lg:hidden order-1 -mx-3 sm:mx-0 touch-pan-y" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <div className="sticky top-0 z-20 bg-hunter-50 px-3 sm:px-0 pb-2 pt-1 flex items-center gap-1">
          <button aria-label="Previous month" onClick={prevMonth} className="btn btn-secondary w-11 px-0"><ChevronLeft size={18} /></button>
          <h2 className="flex-1 text-center text-[22px] leading-none font-medium text-hunter-700 display">{MONTH_NAMES[shownMonth.month]} <span className="block sm:inline text-sm sm:text-[22px] leading-none mt-0.5 text-slate-500">{shownMonth.year}</span></h2>
          <button aria-label="Next month" onClick={nextMonth} className="btn btn-secondary w-11 px-0"><ChevronRight size={18} /></button>
          <button onClick={() => onRequestLeave()} aria-label="Request leave" className="btn btn-primary ml-1"><Plus size={16} /> Request</button>
        </div>
        {swipeHintVisible && <p className="text-center text-xs text-slate-600 pb-2">Swipe left or right to change month</p>}
        <div key={`${shownMonth.year}-${shownMonth.month}`} className="motion-safe:animate-[fadeIn_200ms_ease-out]">
          <MonthGrid year={shownMonth.year} month={shownMonth.month} {...cellProps} />
        </div>
      </div>
      <div className="hidden lg:grid gap-4 grid-cols-2 items-start">
        {months.map(m => <MonthGrid key={`${m.year}-${m.month}`} year={m.year} month={m.month} {...cellProps} />)}
      </div>

      {/* Key to the calendar */}
      <details className="order-3 lg:order-none mb-6 group" open={window.innerWidth >= 1024 || undefined}>
        <summary className="cursor-pointer px-1 py-2.5 min-h-[44px] text-sm font-medium text-slate-700">What the colours mean</summary>
        <div className="px-1 pt-1 grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-x-5 gap-y-2.5 text-[13px] text-slate-700">
          {LEAVE_KEYS.map(k => <span key={k} className="flex items-center gap-2"><span className="w-9 shrink-0 flex"><span {...dayChip(k)}><b>{k}</b></span></span>{LEAVE_TYPES[k].full}</span>)}
          <span className="flex items-center gap-2"><span className="w-9 h-5 rounded-[3px] bg-white border border-dashed border-slate-500 shrink-0"></span>Waiting for approval</span>
          <span className="flex items-center gap-2"><span className="w-9 h-5 shrink-0" style={{ backgroundColor: getLabelBg("PH"), boxShadow: `inset 0 4px 0 ${PH_LABEL_COLOR}` }}></span>Public holiday</span>
          <span className="flex items-center gap-2"><span className="w-9 h-5 shrink-0" style={{ backgroundColor: getLabelBg("Event"), boxShadow: `inset 0 4px 0 ${EVENT_LABEL_COLOR}` }}></span>Event</span>
          <span className="flex items-center gap-2"><span className="w-9 h-1 shrink-0" style={{ backgroundColor: LEAVE_TYPES.PL.dot }}></span>On PL or SPL</span>
          <span className="flex items-center gap-2"><span className="w-9 h-5 bg-slate-100 border border-slate-200 shrink-0"></span>Full or locked</span>
          <span className="flex items-center gap-2 col-span-full"><span className="w-9 flex justify-center shrink-0"><Places used={1} max={settings.maxSlotsPerDay} /></span>Places taken, of {settings.maxSlotsPerDay} a day. PL, SPL and the OFF days within them don't take one.</span>
        </div>
      </details>
    </div>
  );
}

// Places taken that day, one dot each, so a busy week shows without reading.
// The numbers are in the day's label for screen readers.
function Places({ used, max }) {
  const full = used >= max;
  if (max > 5) return <span className={`text-[11px] px-0.5 tabular-nums ${full ? "text-red-700 font-semibold" : "text-slate-600"}`}>{full ? "Full" : `${used}/${max}`}</span>;
  return (
    <span className="flex items-center gap-[3px] px-0.5">
      {full ? <span className="text-[11px] font-semibold text-red-700">Full</span>
        : Array.from({ length: max }, (_, i) => <span key={i} className={`w-[7px] h-[7px] rounded-full ${i < used ? "bg-hunter-500" : "border border-slate-400"}`}></span>)}
    </span>
  );
}

const MonthGrid = memo(function MonthGrid({ year, month, requests, requestsByDate, members, settings, labelsByDate, closedDays, lockedSet, onDayClick }) {
  const weeks = getMonthGrid(year, month);
  const today = todayStr();
  const monthLocked = isMonthLocked(year, month);
  return (
    <div className="bg-white sm:rounded-sm border-y sm:border border-slate-200 shadow-sm overflow-hidden">
      <h2 className="hidden lg:flex px-4 pt-4 pb-3 display text-[28px] leading-none font-medium text-hunter-700 items-baseline gap-2">
        {MONTH_NAMES[month]} <span className="text-slate-500">{year}</span>{monthLocked && <span className="ml-auto self-center flex items-center gap-1 text-xs text-slate-600" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}><Lock size={13} />Locked</span>}
      </h2>
      <div className="grid grid-cols-7 text-xs text-slate-600 border-b border-slate-200">
        {DAY_NAMES.map(d => <div key={d} className="text-center lg:text-left lg:px-2 py-1.5 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {weeks.flat().map((date, idx) => {
          const dateStr = toDateStr(date);
          const inMonth = date.getMonth() === month;
          const allDayReqs = requestsByDate.get(dateStr) || [];
          // Who's away first, then people waiting for approval, then who's
          // working, so shifts never push someone's leave into "+2 more".
          const rank = r => (SHIFT_CODES.includes(r.type) ? 2 : r.status === "pending" ? 1 : 0);
          // PL and SPL run for weeks and take no place, so they (and the OFF and
          // PH days within them) are a ribbon along the bottom, not a name.
          const ribbon = allDayReqs.filter(r => onParental(r, requests));
          const dayReqs = allDayReqs.filter(r => r.status !== "rejected" && !ribbon.includes(r)).sort((a, b) => rank(a) - rank(b));
          // Slots = pending + approved leave (working shifts A/C don't take one).
          const used = allDayReqs.filter(r => takesPlace(r, requests)).length;
          const max = settings.maxSlotsPerDay;
          const closed = closedDays.has(dateStr);
          const full = !closed && used >= max;
          const isToday = dateStr === today;
          const dayLabels = labelsByDate.get(dateStr) || [];
          const cellLocked = isDateLocked(dateStr, lockedSet);
          const hasAnyLabel = dayLabels.length > 0;

          let cellBg = "bg-white";
          let cellStyle = {};
          const primaryLabel = inMonth && hasAnyLabel ? (dayLabels.find(l => isPHLabel(l.text)) || dayLabels[0]) : null;
          if (!inMonth) { cellBg = "bg-slate-50"; }
          else if (cellLocked || full) { cellBg = "bg-slate-100"; }
          if (primaryLabel) { cellStyle = { backgroundColor: getLabelBg(primaryLabel.text) }; }
          // A band across the top marks PH and event days: a shape as well as a
          // tint. Stacks with the "today" ring as both are inset shadows.
          const ringLayers = [];
          if (isToday) ringLayers.push("inset 0 0 0 2px #589D6F");
          if (primaryLabel) ringLayers.push(`inset 0 4px 0 ${getLabelColor(primaryLabel.text)}`);
          if (ringLayers.length) cellStyle.boxShadow = ringLayers.join(", ");

          // Slot counter — muted text only, no coloured pill

          return (
            <button key={idx} onClick={() => onDayClick(dateStr)}
              aria-label={`${date.getDate()} ${MONTH_NAMES[month]}, ${closed ? "store closed" : `${used} of ${max} slots used`}${full ? ", full" : ""}${dayLabels.length > 0 ? ", " + dayLabels.map(l => l.text).join(", ") : ""}${ribbon.map(r => `, ${members.find(m => m.id === r.memberId)?.name || "someone"} on parental leave`).join("")}`}
              className={`text-left border-b border-r border-slate-200/70 p-0.5 pt-1.5 sm:p-1.5 sm:pt-2 min-h-[104px] sm:min-h-[116px] min-w-0 flex flex-col gap-0.5 hover:brightness-[0.97] active:brightness-[0.95] transition-[filter,background-color] ${cellBg}`}
              style={cellStyle}>
              <div className="flex items-center justify-between">
                <div className={`px-0.5 text-[13px] font-semibold ${isToday ? "inline-flex items-center justify-center w-5 h-5 rounded-full bg-hunter-700 text-white" : !inMonth ? "text-slate-600" : "text-slate-700"}`}>
                  {date.getDate()}
                </div>
                {inMonth && (closed ? <span className="text-[11px] px-0.5 text-slate-600">Closed</span> : <Places used={used} max={max} />)}
              </div>

              {/* Label chips — bumped from 9px to 10px min */}
              {dayLabels.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {dayLabels.map(l => (
                    <div key={l.id} title={l.text} className="text-[11px] leading-tight px-0.5 py-0.5 font-semibold line-clamp-2 break-words" style={{ color: getLabelInk(l.text) }}>{l.text}</div>
                  ))}
                </div>
              )}

              {/* Name on every chip; the type code joins it once there's room */}
              <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                {dayReqs.slice(0, 5).map(r => {
                  const name = members.find(m => m.id === r.memberId)?.name || "?";
                  const pending = r.status === "pending";
                  return (
                    <div key={r.id} title={`${name} - ${LEAVE_TYPES[r.type]?.full || r.type}${pending ? " (waiting for approval)" : ""}`} {...dayChip(r.type, pending)}>
                      <span className="hidden sm:inline font-bold shrink-0">{r.type}</span>
                      <span className="overflow-hidden whitespace-nowrap sm:text-ellipsis">{name}</span>
                    </div>
                  );
                })}
                {dayReqs.length > 5 && <div className="text-[11px] text-slate-600 px-0.5">+{dayReqs.length - 5} more</div>}
              </div>
              {ribbon.map(r => {
                const name = members.find(m => m.id === r.memberId)?.name || "?";
                // Named where it starts, and again at the start of each week and month.
                const before = (requestsByDate.get(addDaysStr(dateStr, -1)) || []).some(x => x.memberId === r.memberId && onParental(x, requests));
                const type = PARENTAL_FIELDS[r.type] ? r.type : "PL";
                return (
                  <div key={r.id} title={`${name} - ${LEAVE_TYPES[r.type]?.full || r.type}`} className="-mx-0.5 sm:-mx-1.5 last:-mb-0.5 sm:last:-mb-1.5">
                    {(!before || idx % 7 === 0 || date.getDate() === 1) && <div className="text-[11px] leading-[14px] tracking-tight px-1 sm:px-1.5 text-slate-700 whitespace-nowrap overflow-hidden"><span className="font-bold">{r.type}</span> {name}</div>}
                    <div className="h-1" style={{ backgroundColor: PARENTAL_FIELDS[r.type] ? LEAVE_TYPES[type].dot : LEAVE_TYPES[type].line }}></div>
                  </div>
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
});

// ===================== Who Am I (device identity) =====================
function WhoAmIModal({ members, updateMembers, onPick, onClose, current }) {
  const [verifying, setVerifying] = useState(null);
  const [q, setQ] = useState("");
  useEscape(onClose);
  const shown = q.trim() ? members.filter(m => m.name.toLowerCase().includes(q.trim().toLowerCase())) : members;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm">
          <div className="display text-xl font-medium text-hunter-700 flex items-center gap-2"><Users size={16} className="text-hunter-600" />Who are you?</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-500" /></button>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-600 mb-3">Pick your name — leave requests on this device will be made as you. You'll need your passcode.</p>
          {members.length > 6 && (
            <div className="relative mb-2">
              <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={q} onChange={e => setQ(e.target.value)} autoFocus placeholder="Search your name…" className="w-full border border-slate-200 rounded-sm pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" />
            </div>
          )}
          <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
            {shown.map(m => (
              <button key={m.id} onClick={() => setVerifying(m)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-sm border text-sm text-left transition ${m.id === current ? "border-hunter-400 bg-hunter-50 font-semibold text-hunter-800" : "border-slate-100 text-slate-700 hover:border-hunter-200 hover:bg-hunter-50/40"}`}>
                <span className="flex items-center gap-1.5">{m.name}{m.isKeyholder && <Key size={12} className="text-amber-500" />}</span>
                {m.passcode ? <Lock size={12} className="text-slate-500" /> : <span className="text-[11px] text-slate-600">no code yet</span>}
              </button>
            ))}
            {members.length === 0 && <div className="text-sm text-slate-600 text-center py-4">No team members yet.</div>}
            {members.length > 0 && shown.length === 0 && <div className="text-sm text-slate-600 text-center py-4">No name matches "{q}".</div>}
          </div>
          <button onClick={onClose} className="btn-link w-full justify-center mt-1">Skip for now</button>
        </div>
      </div>
      {verifying && <div onClick={e => e.stopPropagation()}><PasscodeModal member={verifying} updateMembers={updateMembers} onClose={() => setVerifying(null)} onVerified={() => { onPick(verifying.id); setVerifying(null); }} /></div>}
    </div>
  );
}

// ===================== Passcode Modal =====================
function PasscodeModal({ member, onVerified, onClose, updateMembers }) {
  const [mode, setMode] = useState(member.passcode ? "verify" : "none");
  useEscape(onClose);
  const [current, setCurrent] = useState(""); const [pass1, setPass1] = useState(""); const [pass2, setPass2] = useState(""); const [error, setError] = useState("");
  const valid = v => /^\d{4,8}$/.test(v);
  function save(c) { updateMembers(ms => ms.map(m => m.id === member.id ? { ...m, passcode: c, mustChangeCode: false } : m)); }
  function handleVerify() { if (current === member.passcode) { setError(""); if (member.mustChangeCode) setMode("setup"); else onVerified(); } else setError("Incorrect passcode."); }
  function handleSetup() { if (!valid(pass1)) { setError("4–8 digits required."); return; } if (pass1 !== pass2) { setError("Passcodes do not match."); return; } if (pass1 === member.passcode) { setError("Please choose a different code from the starter code."); return; } save(pass1); onVerified(); }
  function handleChange() { if (current !== member.passcode) { setError("Current passcode incorrect."); return; } if (!valid(pass1)) { setError("4–8 digits required."); return; } if (pass1 !== pass2) { setError("New passcode and confirmation don't match."); return; } save(pass1); onVerified(); }
  const inp = "w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-hunter-200";
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="display text-xl font-medium text-hunter-700 flex items-center gap-2"><Key size={16} className="text-hunter-600" />{member.name}'s Passcode</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-500" /></button>
        </div>
        <div className="p-4 space-y-3">
          {mode === "none" && <>
            <p className="text-sm text-slate-600">{member.name} doesn't have a passcode yet. Ask your manager for a starter code, then come back here.</p>
            <button onClick={onClose} className="btn btn-secondary w-full">OK</button>
          </>}
          {mode === "verify" && <>
            <label className="text-xs font-medium text-slate-600">{member.mustChangeCode ? "Enter the starter code from your manager" : "Enter your passcode"}</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleVerify} className="btn btn-primary w-full">Unlock</button>
            {!member.mustChangeCode && <button onClick={() => { setMode("change"); setError(""); setPass1(""); setPass2(""); }} className="btn-link w-full justify-center">Change my passcode</button>}
            <p className="text-xs text-slate-600 text-center">Forgot it? Ask your manager to reset it in Team Members.</p>
          </>}
          {mode === "setup" && <>
            <p className="text-xs text-slate-600">Now choose your own 4–8 digit passcode, {member.name}. You'll need it to request or change your leave.</p>
            <label className="text-xs font-medium text-slate-600">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            <label className="text-xs font-medium text-slate-600">Confirm</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleSetup} className="btn btn-primary w-full">Set & continue</button>
          </>}
          {mode === "change" && <>
            <label className="text-xs font-medium text-slate-600">Current passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-600">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-600">Confirm new</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleChange} className="btn btn-primary w-full">Save & continue</button>
            <button onClick={() => { setMode("verify"); setError(""); }} className="btn-link w-full justify-center mt-1">Back</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// ===================== Edit Request Modal =====================
function EditRequestModal({ request, requests, member, labels, isLocked, onSave, onClose, validate, canOverride }) {
  const [picked, setPicked] = useState({}); // request id -> newly chosen type
  const [reason, setReason] = useState(request.reason || "");
  const [error, setError] = useState("");
  useEscape(onClose);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState([]);
  // Every day of the leave this request belongs to, so it can be changed (and
  // its OFF days counted) as a whole.
  const byDate = new Map(requests.filter(r => r.memberId === request.memberId && r.status !== "rejected").map(r => [r.date, r]));
  byDate.set(request.date, request);
  const rows = stretchAround(request.date, d => byDate.has(d)).map(d => byDate.get(d));
  const typeOf = r => picked[r.id] ?? r.type;
  const parental = rows.some(r => PARENTAL_FIELDS[typeOf(r)]);
  const off = rows.filter(r => typeOf(r) === "OFF").length, min = minOffFor(rows.length), max = maxOffFor(rows.length);
  const here = useRef(null);
  useEffect(() => { here.current?.scrollIntoView({ block: "nearest" }); }, []);
  async function save(allowReason) {
    const at = new Date().toISOString();
    const retyped = rows.filter(r => typeOf(r) !== r.type).map(r => ({ ...r, type: typeOf(r), updatedAt: at }));
    setBusy(true); setError("");
    const res = retyped.length ? await validate(retyped) : {};
    setBusy(false);
    if (res.error) { setProblems([]); setError(res.error); return; }
    const found = res.problems || [];
    if (found.length && !canOverride) { setError(found[0].text); return; }
    // Only what was shown on screen can be allowed; anything new is shown first.
    if (found.length && !(allowReason && found.every(f => problems.some(x => x.text === f.text)))) { setProblems(found); return; }
    const override = found.length ? { override: overrideNote(found, allowReason) } : {};
    const changed = new Map(retyped.map(r => [r.id, { ...r, ...override }]));
    if (reason.trim() !== (request.reason || "")) changed.set(request.id, { ...(changed.get(request.id) || request), reason: reason.trim(), updatedAt: at });
    onSave([...changed.values()]);
  }
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Edit leave" className="bg-white rounded-sm shadow-xl w-full max-w-sm max-h-[88vh] flex flex-col animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="display text-xl font-medium text-hunter-700 flex items-center gap-2"><Pencil size={16} className="text-hunter-600" />Edit {member?.name}'s leave</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-500" /></button>
        </div>
        <div className="p-4 space-y-3 overflow-y-auto custom-scrollbar">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">{rows.length > 1 ? `${fmtDate(rows[0].date)} to ${fmtDate(rows[rows.length - 1].date)}, ${rows.length} days` : "Leave type"}</div>
            <ul className="border border-slate-200 rounded-sm divide-y divide-slate-100 max-h-72 overflow-y-auto custom-scrollbar">
              {rows.map(r => {
                const locked = isLocked(r.date), current = r.id === request.id, label = `${DAY_NAMES[(parseDateStr(r.date).getDay() + 6) % 7]}, ${fmtDate(r.date)}`;
                return (
                  <li key={r.id} ref={current ? here : null} className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${current ? "bg-hunter-50" : ""}`}>
                    <span className={`text-sm whitespace-nowrap flex items-center gap-1 ${current ? "font-semibold text-slate-900" : "text-slate-700"}`}>{label}{locked && <Lock size={12} className="text-slate-500" aria-label="Locked" />}</span>
                    <select aria-label={`Leave type for ${label}`} disabled={locked} value={typeOf(r)} onChange={e => { const v = e.target.value; setPicked(p => ({ ...p, [r.id]: v })); setProblems([]); setError(""); }}
                      className={`w-[170px] text-ellipsis border rounded-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 disabled:opacity-60 ${typeOf(r) !== r.type ? "border-hunter-500 font-semibold" : "border-slate-200"}`}>
                      {[...leaveKeysFor(member), ...(LEAVE_TYPES[r.type]?.rosterOnly ? [r.type] : [])].filter(k => k === r.type || phDayTypeOk(labels, r.date, k)).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}
                    </select>
                  </li>
                );
              })}
            </ul>
            {rows.length > 2 && !parental && <p className={`text-xs mt-1.5 ${off < min || off > max ? "text-amber-800 font-medium" : "text-slate-600"}`}>{off} OFF in {rows.length} days. {offRangeText(rows.length)}</p>}
            {parental && <p className="text-xs mt-1.5 text-slate-600">{PARENTAL_NOTE}</p>}
          </div>
          <label className="block text-xs font-medium text-slate-600">Reason for {fmtDate(request.date)} (optional)
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} className="w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm font-normal text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-hunter-200" /></label>
          {error && <div role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm p-2">{error}</div>}
          {problems.length > 0 ? <OverrideBox problems={problems} busy={busy} onAllow={save} /> : <button onClick={() => save()} disabled={busy} className="btn btn-primary w-full">{busy ? "Checking…" : "Save changes"}</button>}
        </div>
      </div>
    </div>
  );
}

// ===================== Day Modal =====================
function DayModal({ dateStr, requests, members, labels, settings, updateRequests, updateMembers, lockedSet, lockedRanges, onClose, onSelectMember, selectedMemberId, alUsed, phUsed, cclUsed, allRequests, onRequestLeave, managerAuthed, me, refresh, showToast }) {
  const dayRequests = requests.filter(r => r.date === dateStr);
  const dayLabels = (labels || []).filter(l => l.date === dateStr);
  const slotsUsed = dayRequests.filter(r => takesPlace(r, allRequests)).length;
  const full = !isClosedDay(labels, dateStr) && slotsUsed >= settings.maxSlotsPerDay;
  const date = parseDateStr(dateStr);
  const dateYear = date.getFullYear();
  const niceDate = `${DAY_NAMES[(date.getDay() + 6) % 7]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  const selectedMember = selectedMemberId ? members.find(m => m.id === selectedMemberId) : null;
  const locked = isDateLocked(dateStr, lockedSet);
  const manuallyLocked = !isMonthLocked(date.getFullYear(), date.getMonth()) && lockedSet.has(dateStr);
  const lockReason = manuallyLocked ? (lockedRanges.find(r => parseDateStr(r.end) >= date && parseDateStr(r.start) <= date)?.label) : null;
  const [passcodeFor, setPasscodeFor] = useState(null);
  const [passcodeForDelete, setPasscodeForDelete] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);
  useEscape(onClose);
  const isMine = r => me?.id === r.memberId;
  const canSeeReason = r => managerAuthed || isMine(r);
  function handleSaveEdit(updated) {
    applyEdits(updateRequests, updated, managerAuthed); setEditingRequest(null);
  }
  function removeRequest(r) {
    updateRequests(rs => rs.filter(x => x.id !== r.id));
    showToast("Leave request deleted", () => updateRequests(rs => rs.some(x => x.id === r.id) ? rs : [...rs, r]));
  }
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm z-10">
          <div>
            <div className="panel-title flex flex-wrap items-center gap-x-2">{niceDate}{locked && <Lock size={14} className="text-slate-500" />}</div>
            <div className="text-xs text-slate-600 mt-0.5">{slotsUsed}/{settings.maxSlotsPerDay} places taken{full ? ", full" : ""}{managerAuthed ? ". You're in as manager" : ""}</div>
            {manuallyLocked && <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><ShieldAlert size={12} />Locked by manager{lockReason ? `: ${lockReason}` : ""}</div>}
          </div>
          <button aria-label="Close" onClick={onClose} className="p-2 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-500" /></button>
        </div>
        {dayLabels.length > 0 && (
          <div className="px-4 pt-3 space-y-1">
            {dayLabels.map(l => (
              <div key={l.id} className="flex items-center gap-2 text-sm rounded-sm px-2.5 py-1.5 border border-slate-100" style={{ backgroundColor: getLabelBg(l.text) }}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>
                <span className="text-slate-700 font-medium">{l.text}</span>
                <span className="text-[11px] text-slate-600 ml-auto shrink-0">{isPHLabel(l.text) ? "Public holiday" : "Event"}</span>
              </div>
            ))}
          </div>
        )}
        {!selectedMember ? (
          <div className="p-4">
            <button onClick={() => onRequestLeave(dateStr)} disabled={(locked || full) && !managerAuthed} className="btn btn-primary w-full mb-3">
              {full && managerAuthed ? <><Plus size={16} /> Day full, book anyway</> : full ? <>Day full ({slotsUsed}/{settings.maxSlotsPerDay})</> : <><Plus size={16} /> Request leave for this day</>}
            </button>
            {dayRequests.length === 0 ? <div className="text-sm text-slate-500 text-center py-8"><CalendarDays size={20} className="mx-auto mb-2 text-slate-300" />No leave planned for this day.</div> : (
              <div className="space-y-2">
                {dayRequests.map(r => {
                  const member = members.find(m => m.id === r.memberId);
                  const pending = r.status === "pending";
                  const rejected = r.status === "rejected";
                  return (
                    <div key={r.id} className={`flex flex-col p-2.5 rounded-sm border transition ${pending ? "border-hunter-200 border-dashed bg-hunter-50/50" : rejected ? "border-slate-100 bg-slate-50 opacity-70" : "border-slate-100 hover:border-slate-200"}`}>
                      {/* Clickable row with chevron hint */}
                      <button onClick={() => onSelectMember(r.memberId)} className="flex items-center justify-between text-left w-full group">
                        <span className="font-medium text-slate-700 flex items-center gap-1">{member ? member.name : "Unknown"}{member?.isKeyholder && <Key size={12} className="text-amber-500" />}</span>
                        <div className="flex items-center gap-1.5">
                          <TypeChip type={r.type} />
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 transition" />
                        </div>
                      </button>
                      {pending && <div className="text-xs text-hunter-600 mt-1 flex items-center gap-1"><Clock size={12} />Pending manager approval</div>}
                      {rejected && <div className="text-xs text-red-500 mt-1 flex items-center gap-1"><X size={12} />Rejected by manager{r.rejectedAt ? ` · ${fmtTs(r.rejectedAt)}` : ""}{r.rejectReason && canSeeReason(r) ? ` — "${r.rejectReason}"` : ""}</div>}
                      {managerAuthed && r.override && <div className="text-xs text-amber-800 mt-1 flex items-center gap-1"><ShieldAlert size={12} className="shrink-0" />Allowed by manager: {r.override.reason}</div>}
                      {r.reason && canSeeReason(r) && <div className="text-xs text-slate-500 mt-1">"{r.reason}"</div>}
                      <div className="text-[11px] text-slate-600 mt-0.5">{r.createdAt ? `Added ${fmtTs(r.createdAt)}` : ""}{r.updatedAt ? ` · Edited ${fmtTs(r.updatedAt)}` : ""}</div>
                      {(managerAuthed || isMine(r)) && <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {locked && !managerAuthed
                          ? <span className="text-xs text-slate-500 flex items-center gap-1"><Lock size={12} />Locked — contact manager</span>
                          : managerAuthed
                            ? (
                              // Manager: direct edit + delete, no passcode, bypasses lock
                              <>
                                {!rejected && <button onClick={() => setEditingRequest(r)} className="btn btn-secondary btn-sm"><Pencil size={12} />Edit</button>}
                                <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="btn btn-danger btn-sm" onConfirm={() => removeRequest(r)} />
                              </>
                            )
                            : (
                              // Staff: passcode-gated edit + delete
                              <>
                                {!rejected && <button onClick={() => setPasscodeFor(r)} className="btn btn-secondary btn-sm"><Pencil size={12} />Edit</button>}
                                <button onClick={() => setPasscodeForDelete(r)} className="btn btn-danger btn-sm"><Trash2 size={12} />Delete</button>
                              </>
                            )
                        }
                      </div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="p-4">
            <button onClick={() => onSelectMember(null)} className="btn-link mb-2"><ChevronLeft size={14} />Back</button>
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">{selectedMember.name}{selectedMember.isKeyholder && <Key size={14} className="text-amber-500" />}</div>
            {(managerAuthed || me?.id === selectedMember.id) && <div className="text-sm text-slate-600 mb-3 bg-slate-50 rounded-sm p-2.5 space-y-1">
              {usesNewRules(dateYear) ? (() => {
                const u = alUtilization(allRequests, selectedMember, dateYear);
                const ph = memberPhLedger(allRequests, labels, selectedMember.id, dateYear)[date.getMonth()];
                return <>
                  <div className="flex justify-between"><span>AL {dateYear}:</span><span className="font-semibold text-slate-700">{u.applied} of {u.entitlement} applied ({u.pct}%)</span></div>
                  <div className="flex justify-between"><span>Jan–Jun target:</span><span className={`font-semibold text-slate-700`}>{u.h1} of {u.h1Target} booked</span></div>
                  <div className="flex justify-between"><span>PH in {MONTH_NAMES[date.getMonth()]}:</span><span className="font-semibold text-slate-700">{Math.max(ph.left, 0)} available{ph.used ? ` (${ph.used} used)` : ""}</span></div>
                </>;
              })() : <>
                <div className="flex justify-between"><span>AL balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.alBalance || 0) - alUsed(selectedMember.id, dateYear), 0)} left ({alUsed(selectedMember.id, dateYear)} used of {selectedMember.alBalance || 0})</span></div>
                <div className="flex justify-between"><span>PH balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.phBalance || 0) - phUsed(selectedMember.id, dateYear), 0)} left ({phUsed(selectedMember.id, dateYear)} used of {selectedMember.phBalance || 0})</span></div>
              </>}
              {(selectedMember.cclBalance || 0) > 0 && (usesNewRules(dateYear)
                ? <div className="flex justify-between"><span>CCL in {MONTH_NAMES[date.getMonth()]}:</span><span className="font-semibold text-slate-700">{Math.max(memberCclLedger(allRequests, selectedMember, dateYear)[date.getMonth()].left, 0)} available (of {selectedMember.cclBalance} a year)</span></div>
                : <div className="flex justify-between"><span>CCL balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.cclBalance || 0) - cclUsed(selectedMember.id, dateYear), 0)} left ({cclUsed(selectedMember.id, dateYear)} used of {selectedMember.cclBalance || 0})</span></div>)}
              {parentalTypesOf(selectedMember).map(t => <div key={t} className="flex justify-between"><span>{t} balance:</span><span className="font-semibold text-slate-700">{Math.max(parentalTotal(selectedMember, t) - parentalTaken(allRequests, selectedMember.id, t), 0)} left of {parentalTotal(selectedMember, t)}{selectedMember.gplEnd ? ` (by ${fmtDate(selectedMember.gplEnd)})` : ""}</span></div>)}
            </div>}
            <div className="text-xs font-semibold text-slate-600 mb-1">All leave requests in {dateYear}</div>
            <div className="space-y-1 max-h-64 overflow-y-auto custom-scrollbar">
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(dateYear))).sort((a, b) => a.date.localeCompare(b.date)).map(r => (
                <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1 gap-2">
                  <span className="text-slate-600 whitespace-nowrap">{fmtDate(r.date)}</span>
                  {r.status === "pending" && <Clock size={12} className="text-hunter-400" />}
                  {r.status === "rejected" && <span className="text-[11px] font-semibold text-red-700">Rejected</span>}
                  {r.reason && canSeeReason(r) && <span className="text-xs text-slate-600 truncate flex-1 text-right">{r.reason}</span>}
                  <TypeChip type={r.type} />
                  {(r.createdAt || r.updatedAt) && <span className="text-[11px] text-slate-600 whitespace-nowrap flex items-center gap-0.5">{r.updatedAt ? <><Pencil size={9} />{fmtTs(r.updatedAt)}</> : fmtTs(r.createdAt)}</span>}
                </div>
              ))}
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(dateYear))).length === 0 && <div className="text-sm text-slate-600 text-center py-4">No leave requests on record.</div>}
            </div>
          </div>
        )}
      </div>
      {passcodeFor && <PasscodeModal member={members.find(m => m.id === passcodeFor.memberId)} updateMembers={updateMembers} onClose={() => setPasscodeFor(null)} onVerified={() => { setEditingRequest(passcodeFor); setPasscodeFor(null); }} />}
      {passcodeForDelete && <PasscodeModal member={members.find(m => m.id === passcodeForDelete.memberId)} updateMembers={updateMembers} onClose={() => setPasscodeForDelete(null)} onVerified={() => { removeRequest(passcodeForDelete); setPasscodeForDelete(null); }} />}
      {editingRequest && <EditRequestModal request={editingRequest} requests={allRequests} isLocked={d => !managerAuthed && isDateLocked(d, lockedSet)} member={members.find(m => m.id === editingRequest.memberId)} labels={labels} onClose={() => setEditingRequest(null)} onSave={handleSaveEdit} validate={async u => { const latest = await refresh(); return latest ? checkEdits(latest, u) : { error: OFFLINE_ERROR }; }} canOverride={managerAuthed} />}
    </div>
  );
}

// ===================== Request Modal =====================
const DAYS_SHOWN = 14; // longer leave opens on request, so weeks of PL or SPL stay manageable
function RequestModal({ members, updateMembers, requests, labels, settings, lockedSet, managerAuthed, me, onSwitchUser, onClose, onSubmit, refresh, onShowRules, defaultDate }) {
  const initialDate = defaultDate || firstUnlockedMonthStr();
  const staffLocked = !managerAuthed && !!me;
  const [memberId, setMemberId] = useState(staffLocked ? me.id : "");
  useEscape(onClose);
  const [start, setStart] = useState(initialDate);
  const [end, setEnd] = useState(initialDate);
  const [bulkType, setBulkType] = useState("AL");
  const [dayTypes, setDayTypes] = useState({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  const [pendingEntries, setPendingEntries] = useState(null);
  const [passcodeVerified, setPasscodeVerified] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [phNudgeMonths, setPhNudgeMonths] = useState([]);
  const [allowReason, setAllowReason] = useState("");
  const minDate = managerAuthed ? undefined : firstUnlockedMonthStr();

  const thisYear = new Date().getFullYear();
  const selectedMember = members.find(m => m.id === memberId);
  const alUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const alRemaining = (selectedMember?.alBalance || 0) - alUsedCount;
  const phUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "PH" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const phRemaining = (selectedMember?.phBalance || 0) - phUsedCount;
  const cclUsedCount = selectedMember ? memberYearRequests(requests, memberId, "CCL", parseDateStr(start || initialDate).getFullYear()).length : 0;
  const cclRemaining = (selectedMember?.cclBalance || 0) - cclUsedCount;

  const range = parseDateStr(end) >= parseDateStr(start) ? dateRangeArr(start, end) : [];
  // On a Public Holiday (a day carrying a "PH..." label) the only allowed types
  // are PH itself or a working shift (A/C). Anything else picked for that day is
  // automatically booked as PH, and the per-day dropdown only offers those.
  function allowedOn(d, t) { return phDayTypeOk(labels, d, t); }
  // OFF on the same weekdays throughout, so a long leave needn't be set day by
  // day. A type picked for one date still wins.
  const [offWeekdays, setOffWeekdays] = useState([]); // 0 = Monday
  const weekdayOf = d => (parseDateStr(d).getDay() + 6) % 7;
  const weeklyOff = range.length >= 7 ? offWeekdays : [];
  function getType(d) { const t = dayTypes[d] || (weeklyOff.includes(weekdayOf(d)) ? "OFF" : bulkType); return allowedOn(d, t) ? t : "PH"; }
  function setDayType(d, t) { setDayTypes(p => ({ ...p, [d]: t })); }
  function applyBulk() { setDayTypes({}); setOffWeekdays([]); }
  function toggleOffWeekday(w) {
    setOffWeekdays(ws => ws.includes(w) ? ws.filter(x => x !== w) : [...ws, w]);
    setDayTypes(p => Object.fromEntries(Object.entries(p).filter(([d]) => weekdayOf(d) !== w)));
  }
  const withThis = [...requests, ...range.map(d => ({ memberId, date: d, type: getType(d) }))];
  const parentalInRange = range.some(d => PARENTAL_FIELDS[getType(d)]);
  const offInRange = range.filter(d => getType(d) === "OFF").length;

  const alDaysInRange = range.filter(d => getType(d) === "AL").length;
  const phDaysInRange = range.filter(d => getType(d) === "PH").length;
  const cclDaysInRange = range.filter(d => getType(d) === "CCL").length;

  // From 2027 the balance box describes the year (and month) of the start date.
  const startDate = parseDateStr(start || initialDate);
  const startYear = startDate.getFullYear();
  const startMonthIdx = startDate.getMonth();
  const newRules = usesNewRules(startYear);
  const nr = selectedMember && newRules ? (() => {
    const rangePh = range.filter(d => getType(d) === "PH" && d.startsWith(`${startYear}-`));
    const rangeAl = range.filter(d => getType(d) === "AL" && d.startsWith(`${startYear}-`)).length;
    const rangeCcl = range.filter(d => getType(d) === "CCL" && d.startsWith(`${startYear}-`));
    const phBefore = memberPhLedger(requests, labels, memberId, startYear);
    const phAfter = memberPhLedger(requests, labels, memberId, startYear, rangePh);
    const cclBefore = memberCclLedger(requests, selectedMember, startYear);
    const cclAfter = memberCclLedger(requests, selectedMember, startYear, rangeCcl);
    return {
      util: alUtilization(requests, selectedMember, startYear),
      alLeft: alLeftOf(requests, selectedMember, startYear),
      rangeAl,
      rangePh: rangePh.length,
      ph: phBefore[startMonthIdx],
      phShort: shortfallIntroduced(phBefore, phAfter).length > 0,
      rangeCcl: rangeCcl.length,
      ccl: cclBefore[startMonthIdx],
      cclShort: shortfallIntroduced(cclBefore, cclAfter).length > 0,
    };
  })() : null;

  function buildFinal(entries) {
    return entries.map(e => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, memberId, date: e.date, type: e.type, reason: e.reason, status: e.status, pendingReason: e.pendingReason, override: e.override, createdAt: new Date().toISOString() }));
  }

  // Fetch the latest calendar first, so the checks see bookings made on other
  // devices since this screen was opened.
  const [busy, setBusy] = useState(false);
  // Broken rules, tied to the exact days and types they were found for.
  const [problems, setProblems] = useState({ key: "", list: [] });
  const formKey = JSON.stringify([memberId, range.map(d => [d, getType(d)])]);
  const [allDays, setAllDays] = useState(false);
  const shownDays = allDays ? range : range.slice(0, DAYS_SHOWN);
  const shownProblems = problems.key === formKey ? problems.list : [];
  async function handleSubmit(opts = {}) {
    if (busy) return;
    setError(""); setBusy(true);
    const latest = await refresh();
    const problem = latest ? await checkAndSubmit(latest, opts) : OFFLINE_ERROR;
    setBusy(false);
    if (problem) { setError(problem); setStep(1); }
  }
  // Returns an error message, or nothing when submitted / moved to a next step.
  async function checkAndSubmit({ requests, members, labels, lockedRanges, settings }, { passcodeOk = false, confirmed = false, allowReason = "" }) {
    const selectedMember = members.find(m => m.id === memberId);
    const lockedSet = buildLockedSet(lockedRanges);
    if (!selectedMember) return "Please select a team member.";
    if (range.length === 0) return "End date must be on or after start date.";
    if (!managerAuthed) {
      const lockedDates = range.filter(d => isDateLocked(d, lockedSet));
      if (lockedDates.length) return `These dates are locked: ${listDates(lockedDates)}.`;
    }
    const entries = range.map(d => ({ date: d, type: getType(d), reason: reason.trim() }));
    const existingDates = new Set(requests.filter(r => r.memberId === memberId && r.status !== "rejected").map(r => r.date));
    const dupes = entries.filter(e => existingDates.has(e.date)).map(e => e.date);
    if (dupes.length) return `This member already has an entry on: ${listDates(dupes)}.`;
    const ruleErr = leftError(selectedMember, entries) || phDayError(labels, entries) || leaveBalanceError(requests, labels, selectedMember, entries);
    if (ruleErr) return ruleErr;
    const found = rosterProblems({ requests, members, labels, settings }, selectedMember, entries);
    if (found.length && !managerAuthed) return found[0].text;
    // Only what was shown on screen can be allowed; anything new is shown first.
    const allowed = found.length > 0 && allowReason && found.every(f => shownProblems.some(x => x.text === f.text));
    if (found.length && !allowed) { setProblems({ key: formKey, list: found }); setStep(1); return null; }
    const override = allowed ? overrideNote(found, allowReason) : undefined;

    // 2027 onwards: months where this member is sitting on the maximum PH
    // (and isn't using any here) get a nudge to use some.
    const nudgeMonths = [];
    for (const y of [...new Set(entries.map(e => Number(e.date.slice(0, 4))))].filter(usesNewRules)) {
      const yEntries = entries.filter(e => e.date.startsWith(`${y}-`));
      if (yEntries.some(e => e.type === "PH")) continue;
      const phBefore = memberPhLedger(requests, labels, memberId, y);
      new Set(yEntries.map(e => Number(e.date.slice(5, 7)) - 1)).forEach(mi => { if (phBefore[mi].left >= PH_MAX_HELD) nudgeMonths.push(`${MONTH_NAMES[mi]} ${y}`); });
    }

    // All checks passed — verify identity only now, at the point of commitment
    if (!managerAuthed && !passcodeVerified && !passcodeOk) { setShowPasscode(true); return null; }

    // RO (time in-lieu off) from staff always needs the manager's OK.
    const finalEntries = entries.map(e => {
      const roApproval = e.type === "RO" && !managerAuthed;
      return { ...e, override, status: roApproval ? "pending" : "approved", pendingReason: roApproval ? "ro" : undefined };
    });
    const pendingDates = finalEntries.filter(e => e.status === "pending");
    if (!confirmed && (pendingDates.length > 0 || nudgeMonths.length > 0)) { setPhNudgeMonths(nudgeMonths); setPendingEntries(finalEntries); setAllowReason(allowReason); setStep(2); return null; }
    return await onSubmit(buildFinal(finalEntries)) ? null : "Couldn't save your request, so nothing was booked. Please check your connection and try again.";
  }

  if (step === 2 && pendingEntries) {
    const roDates = pendingEntries.filter(e => e.status === "pending" && e.pendingReason === "ro").map(e => e.date);
    const aDates = pendingEntries.filter(e => e.status === "approved").map(e => e.date);
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
        <div className="bg-white rounded-sm shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm">
            <div className="display text-xl font-medium text-hunter-700 flex items-center gap-2">{roDates.length > 0 ? <><Clock size={16} className="text-hunter-500" />Manager Approval Needed</> : <><AlertTriangle size={16} className="text-amber-500" />Before you submit</>}</div>
            <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-500" /></button>
          </div>
          <div className="p-4 space-y-3">
            {roDates.length > 0 && <div className="text-sm text-slate-600 bg-hunter-50 border border-hunter-200 rounded-sm p-3">
              <div className="font-medium mb-1">{roDates.map(fmtDate).join(", ")}</div>
              Time in-lieu Off (RO) needs <span className="font-semibold">manager approval</span>. {roDates.length !== 1 ? "These days stay" : "This day stays"} pending until the manager approves.
            </div>}
            {phNudgeMonths.length > 0 && <div className="text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-sm p-3">
              <div className="font-medium mb-1 flex items-center gap-1.5"><AlertTriangle size={13} className="text-amber-600" />You're holding {PH_MAX_HELD} PH in {phNudgeMonths.join(", ")}</div>
              {PH_MAX_HELD} is the most anyone can hold — a public holiday earned while you're at {PH_MAX_HELD} is lost. Consider using some of these days as <span className="font-semibold">PH</span> instead. Go back to change the leave type, or submit as is.
            </div>}
            {aDates.length > 0 && <div className="text-sm text-slate-600 bg-hunter-50 border border-hunter-200 rounded-sm p-3 flex items-start gap-2"><CheckCircle2 size={16} className="text-hunter-600 mt-0.5 shrink-0" /><div>{aDates.map(fmtDate).join(", ")} will appear on the calendar right away.</div></div>}
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="btn btn-secondary flex-1">Back</button>
              <button onClick={() => handleSubmit({ passcodeOk: true, confirmed: true, allowReason })} disabled={busy} className="btn btn-primary flex-1">{busy ? "Submitting…" : "Confirm and submit"}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cls = "w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-400 bg-white appearance-none";
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-lg max-h-full sm:max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm z-10">
          <div className="display text-xl font-medium text-hunter-700 flex items-center gap-2"><Plus size={16} className="text-hunter-600" />New Leave Request</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-500" /></button>
        </div>
        <div className="p-4 space-y-3">
          {members.length === 0 && <div className="text-sm text-hunter-600 bg-hunter-50 border border-hunter-200 rounded-sm p-2">No team members yet. Add them in the Manager page first.</div>}
          {staffLocked ? (
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-sm px-3 py-2">
              <span className="text-sm text-slate-700">Requesting as <span className="font-semibold">{me.name}</span></span>
              <button onClick={onSwitchUser} className="btn-link"><UserSwitch size={12} />Not you?</button>
            </div>
          ) : (
            <div>
              <label className="text-xs font-medium text-slate-600">Team member</label>
              <select value={memberId} onChange={e => { setMemberId(e.target.value); setPasscodeVerified(false); }} className={cls}>
                <option value="">Select team member</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}{m.isKeyholder ? " (Keyholder)" : ""}</option>)}
              </select>
            </div>
          )}

          {showPasscode && selectedMember && (
            <PasscodeModal member={selectedMember} updateMembers={updateMembers} onClose={() => setShowPasscode(false)} onVerified={() => { setPasscodeVerified(true); setShowPasscode(false); handleSubmit({ passcodeOk: true }); }} />
          )}

          {memberId && selectedMember && (
            <div className="bg-slate-50 rounded-sm p-2.5 space-y-1.5">
              <div className="text-xs font-semibold text-slate-600 mb-1">Leave Balance{nr ? ` · ${startYear}` : ""}</div>
              {nr ? <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.AL.dot }}></span>Annual Leave (AL)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${nr.rangeAl > nr.alLeft ? "text-red-600" : "text-hunter-700"}`}>
                    {nr.alLeft} left{nr.rangeAl > 0 ? ` · using ${nr.rangeAl}` : ""}{nr.rangeAl > nr.alLeft && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 pl-3.5">
                  Applied {nr.util.applied} of {nr.util.entitlement} ({nr.util.pct}%) · {nr.util.h1Behind
                    ? <span>{nr.util.h1} of {nr.util.h1Target} booked for Jan–Jun</span>
                    : <span className="text-hunter-700">Jan–Jun target met ({nr.util.h1}/{nr.util.h1Target})</span>}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.PH.dot }}></span>Public Holiday (PH)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${nr.phShort ? "text-red-600" : nr.ph.left >= PH_MAX_HELD ? "text-amber-700" : "text-hunter-700"}`}>
                    {Math.max(nr.ph.left, 0)} available in {MONTH_NAMES[startMonthIdx].slice(0, 3)}{nr.rangePh > 0 ? ` · using ${nr.rangePh}` : ""}{nr.phShort && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
                {nr.ph.left >= PH_MAX_HELD && <div className="text-[11px] text-amber-800 pl-3.5">You're at the {PH_MAX_HELD}-PH maximum. New public holidays are lost until you use some.</div>}
                {(selectedMember.cclBalance || 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.dot }}></span>Child Care Leave (CCL)</span>
                    <span className={`text-xs font-semibold flex items-center gap-1 ${nr.cclShort ? "text-red-600" : "text-hunter-700"}`}>
                      {Math.max(nr.ccl.left, 0)} available in {MONTH_NAMES[startMonthIdx].slice(0, 3)}{nr.rangeCcl > 0 ? ` · using ${nr.rangeCcl}` : ""}{nr.cclShort && <><AlertTriangle size={11} />insufficient</>}
                    </span>
                  </div>
                )}
              </> : <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.AL.dot }}></span>Annual Leave (AL)</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${alDaysInRange > alRemaining ? "text-red-600" : alRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                  {alRemaining} left{alDaysInRange > 0 ? ` · using ${alDaysInRange}` : ""}{alDaysInRange > alRemaining && <><AlertTriangle size={11} />insufficient</>}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.PH.dot }}></span>Public Holiday (PH)</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${phDaysInRange > phRemaining ? "text-red-600" : phRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                  {phRemaining} left{phDaysInRange > 0 ? ` · using ${phDaysInRange}` : ""}{phDaysInRange > phRemaining && <><AlertTriangle size={11} />insufficient</>}
                </span>
              </div>
              </>}
              {!nr && (selectedMember?.cclBalance || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.dot }}></span>Child Care Leave (CCL)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${cclDaysInRange > cclRemaining ? "text-red-600" : cclRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                    {cclRemaining} left{cclDaysInRange > 0 ? ` · using ${cclDaysInRange}` : ""}{cclDaysInRange > cclRemaining && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
              )}
              {parentalTypesOf(selectedMember).map(t => {
                const left = parentalTotal(selectedMember, t) - parentalTaken(requests, memberId, t), using = range.filter(d => getType(d) === t).length;
                return (
                  <div key={t} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-600 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES[t].dot }}></span>{LEAVE_TYPES[t].full} ({t}){selectedMember.gplEnd ? `, by ${fmtDate(selectedMember.gplEnd)}` : ""}</span>
                    <span className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${using > left ? "text-red-600" : "text-hunter-700"}`}>{left} left{using > 0 ? ` · using ${using}` : ""}{using > left && <AlertTriangle size={11} />}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div><label className="text-xs font-medium text-slate-600">Start date</label><input type="date" value={start} onChange={e => { const v = e.target.value; setStart(v); setEnd(v); }} min={minDate} className={cls} /></div>
            <div><label className="text-xs font-medium text-slate-600">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} min={minDate && minDate > start ? minDate : start} className={cls} /></div>
          </div>
          {start > end && <div className="text-xs text-red-600">End date must be on or after start date.</div>}
          <div className="flex items-end gap-2">
            <div className="flex-1"><label className="text-xs font-medium text-slate-600">Default leave type</label>
              <select value={bulkType} onChange={e => setBulkType(e.target.value)} className={cls}>{leaveKeysFor(selectedMember).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}</select></div>
            <button onClick={applyBulk} className="btn btn-secondary min-h-[38px]">Apply to all</button>
          </div>
          {range.length >= 7 && (
            <div role="group" aria-label="OFF every week on">
              <div className="text-xs font-medium text-slate-600 mb-1">OFF every week on</div>
              <div className="grid grid-cols-7 gap-1">{DAY_NAMES.map((n, w) => <button key={n} type="button" aria-pressed={offWeekdays.includes(w)} onClick={() => toggleOffWeekday(w)} className={`min-h-[40px] rounded-sm border text-[13px] font-semibold transition ${offWeekdays.includes(w) ? "bg-hunter-700 border-hunter-700 text-white" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"}`}>{n}</button>)}</div>
            </div>
          )}
          {range.length > 0 && (
            <div>
              <label className="text-xs font-medium text-slate-600">Per-day leave type</label>
              <div className="mt-1 border border-slate-200 rounded-sm divide-y divide-slate-100">
                {shownDays.map(d => {
                  const date = parseDateStr(d);
                  const dLocked = isDateLocked(d, lockedSet);
                  const dFull = !isClosedDay(labels, d) && takesPlace({ memberId, date: d, type: getType(d) }, withThis) && requests.filter(r => r.date === d && r.memberId !== memberId && takesPlace(r, requests)).length >= settings.maxSlotsPerDay;
                  const dLabels = (labels || []).filter(l => l.date === d);
                  return (
                    <div key={d} className={`flex items-center justify-between px-3 py-1.5 gap-2 ${dLocked ? "bg-slate-100" : dFull ? "bg-slate-100" : ""}`}>
                      <div className="min-w-0">
                        <span className="text-sm text-slate-700 flex items-center gap-1 whitespace-nowrap">{DAY_NAMES[(date.getDay() + 6) % 7]}, {fmtDate(d)}{dLocked && <Lock size={12} className="text-slate-500" />}{dFull && <span className="text-[11px] font-semibold text-red-700">Full</span>}</span>
                        {dLabels.map(l => (
                          <span key={l.id} className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>{l.text}
                          </span>
                        ))}
                      </div>
                      <select value={getType(d)} onChange={e => setDayType(d, e.target.value)} className="shrink-0 w-[165px] sm:w-auto text-ellipsis border border-slate-200 rounded-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200">
                        {leaveKeysFor(selectedMember).filter(k => allowedOn(d, k)).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}
                      </select>
                    </div>
                  );
                })}
                {range.length > DAYS_SHOWN && <button type="button" onClick={() => setAllDays(v => !v)} aria-expanded={allDays} className="btn-link w-full justify-center">{allDays ? `Show the first ${DAYS_SHOWN} days` : `Show all ${range.length} days`}</button>}
              </div>
              {parentalInRange && <p className="text-xs mt-1.5 text-slate-600">{PARENTAL_NOTE}</p>}
              <p className="text-xs text-slate-600 mt-1">Grey = locked or full. At most {OFF_PER_WEEK} OFF for every 7 days in a row. Every full 7 days needs at least 2, on any days of the leave. Public holidays are always PH (or a working shift). <button type="button" onClick={onShowRules} className="text-hunter-700 underline underline-offset-2">See all rules</button></p>
            </div>
          )}
          <div><label className="text-xs font-medium text-slate-600">Reason (optional)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="e.g. family trip, medical appointment…" className={`${cls} resize-none`} /></div>
          {shownProblems.length > 0 && <OverrideBox problems={shownProblems} busy={busy} onAllow={why => handleSubmit({ allowReason: why })} />}
        </div>
        {/* Always in view, so nobody has to scroll to find out why it won't go through */}
        <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 p-3 sm:px-4 space-y-2">
          {error && <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-sm p-2 max-h-32 overflow-y-auto" style={{ animation: "fadeIn 150ms ease-out both" }}>{error}</div>}
          {range.length > 2 && !parentalInRange && <p className={`text-xs ${offInRange < minOffFor(range.length) || offInRange > maxOffFor(range.length) ? "text-amber-800 font-medium" : "text-slate-600"}`}>{offInRange} OFF in {range.length} days. {offRangeText(range.length)}</p>}
          {shownProblems.length === 0 && <button onClick={() => handleSubmit()} disabled={busy || members.length === 0 || start > end} className="btn btn-primary w-full">{busy ? "Checking…" : "Submit request"}</button>}
        </div>
      </div>
    </div>
  );
}

// ===================== Manager View =====================
const MANAGER_TABS = [
  { id: "reports", label: "Approvals", icon: CheckCircle2 },
  { id: "team", label: "Team", icon: Users },
  { id: "log", label: "Requests", icon: ClipboardList },
  { id: "month", label: "Month end", icon: CalendarDays },
  { id: "labels", label: "Labels", icon: Tag },
  { id: "locked", label: "Locked", icon: Lock },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

function ManagerView({ members, updateMembers, requests, updateRequests, labels, updateLabels, lockedRanges, updateLockedRanges, settings, updateSettings, authed, setAuthed, pwInput, setPwInput, pwError, setPwError, cclUsed, planYear, pendingApprovals, refresh, onOpenDay, showToast }) {
  const [tab, setTab] = useState("reports");
  function leave() { setAuthed(false); setPwInput(""); setPwError(""); }
  const logOut = extra => <button onClick={leave} className={`btn btn-secondary ${extra}`}><LogOut size={15} />Log out</button>;
  function logIn() { if (pwInput === managerPasswordOf(settings)) { setAuthed(true); setPwInput(""); setPwError(""); } else setPwError("Incorrect password."); }
  const totalAlerts = pendingApprovals;

  if (!authed) return (
    <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-hunter-600 p-4 flex items-center gap-3">
        <div className="bg-white/15 rounded-sm p-2"><Lock size={18} className="text-white" /></div>
        <div>
          <div className="font-semibold text-white display text-lg">Manager Login</div>
          <div className="text-xs text-hunter-200/80">Access team management tools</div>
        </div>
      </div>
      <div className="p-5 min-h-[240px] flex items-center justify-center">
        <div className="w-full max-w-sm">
          <input type="password" value={pwInput} onChange={e => setPwInput(e.target.value)} placeholder="Enter manager password" className="w-full border border-slate-200 rounded-sm px-3 py-2.5 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-300 transition" onKeyDown={e => { if (e.key === "Enter") logIn(); }} />
          {pwError && <div role="alert" className="text-sm text-red-600 mb-3 bg-red-50 border border-red-200 rounded-sm px-3 py-2">{pwError}</div>}
          <button onClick={logIn} className="btn btn-primary w-full"><SignIn size={15} />Log in</button>
          <div className="text-xs text-slate-600 mt-3 text-center">Contact your store manager if you need access.</div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
        {/* All always in view: two rows of four on a phone, with Log out last */}
        <div role="tablist" aria-label="Manager" className="grid grid-cols-4 w-full lg:w-auto lg:flex gap-1 p-1 bg-white border border-slate-200 rounded-sm shadow-sm">
          {MANAGER_TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`relative flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-1.5 px-1 lg:px-4 py-2 min-h-[44px] rounded-sm text-[13px] lg:text-sm font-semibold transition-colors ${tab === t.id ? "bg-hunter-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
                <Icon size={16} />{t.label}
                {t.id === "reports" && totalAlerts > 0 && <span key={totalAlerts} className="absolute -top-1 -right-1 bg-red-600 text-white text-[11px] font-semibold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center shadow animate-badge">{totalAlerts}</span>}
                {t.id === "month" && reportOverdue(settings) && <span title="Report overdue" className="absolute -top-1 -right-1 bg-amber-500 text-slate-900 text-[11px] font-bold rounded-full w-[18px] h-[18px] flex items-center justify-center shadow"><span aria-hidden="true">!</span><span className="sr-only">, report overdue</span></span>}
              </button>
            );
          })}
          <button onClick={leave} className="lg:hidden flex flex-col items-center justify-center gap-1 px-1 py-2 min-h-[44px] rounded-sm text-[13px] font-semibold text-slate-600 hover:bg-slate-100"><LogOut size={16} />Log out</button>
        </div>
        {logOut("hidden lg:inline-flex")}
      </div>
      {managerPasswordOf(settings) === FIRST_LOGIN_PASSWORD && (
        <div role="alert" className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-sm p-3 flex items-center justify-between gap-3 flex-wrap">
          <span className="flex items-center gap-1.5"><AlertTriangle size={14} className="shrink-0" />You're still using the original password, which is public. Please change it now.</span>
          <button onClick={() => setTab("settings")} className="btn btn-alert btn-sm">Change password</button>
        </div>
      )}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-3 sm:p-5 min-h-[300px]">
        <div key={tab} style={{ animation: "viewIn 150ms cubic-bezier(0.16, 1, 0.3, 1) both" }}>
          {tab === "reports" && <ReportsPanel members={members} requests={requests} updateRequests={updateRequests} labels={labels} settings={settings} onOpenDay={onOpenDay} showToast={showToast} />}
          {tab === "month" && <MonthEndPanel members={members} requests={requests} updateRequests={updateRequests} labels={labels} settings={settings} showToast={showToast} updateMembers={updateMembers} updateSettings={updateSettings} refresh={refresh} />}
          {tab === "team" && <TeamPanel allMembers={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} cclUsed={cclUsed} currentYear={planYear} labels={labels} showToast={showToast} />}
          {tab === "labels" && <LabelsPanel labels={labels} updateLabels={updateLabels} />}
          {tab === "locked" && <LockedDatesPanel lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} />}
          {tab === "settings" && <SettingsPanel settings={settings} updateSettings={updateSettings} />}
          {tab === "log" && <LogPanel members={members} requests={requests} updateRequests={updateRequests} planYear={planYear} labels={labels} refresh={refresh} showToast={showToast} />}
        </div>
      </div>
    </div>
  );
}

// ---------- Reports & Alerts ----------
// What breaks a rule from today on, with a way to open the day or accept it.
const GROUPS_SHOWN = 6, LINES_SHOWN = 2;
const canAllow = x => ["full", "keyholder", "gap", "offcap", "seven"].includes(x.rule);
function AttentionPanel({ members, requests, updateRequests, labels, settings, onOpenDay, showToast }) {
  const [showAll, setShowAll] = useState(false);
  const [showAllowed, setShowAllowed] = useState(false);
  const [expanded, setExpanded] = useState(new Set());
  const issues = useMemo(() => rosterIssues({ requests, members, labels, settings }, todayStr()), [requests, members, labels, settings]);
  const open = issues.filter(x => !x.allowed), allowed = issues.filter(x => x.allowed);
  function allow(issue) {
    const newest = [...issue.requests].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0];
    const override = { rules: [...(newest.override?.rules || []), issue.rule], reason: newest.override?.reason || "Checked by manager", at: new Date().toISOString() };
    updateRequests(rs => rs.map(r => r.id === newest.id ? { ...r, override } : r));
    showToast("Marked as OK", () => updateRequests(rs => rs.map(r => r.id === newest.id ? { ...r, override: newest.override } : r)));
  }
  // One entry per person. What concerns a whole day (too many off, keyholders)
  // comes first, under "Team". The same problem on several days is one line.
  const groupsOf = list => {
    const by = new Map();
    list.forEach(x => {
      const ids = [...new Set(x.requests.map(r => r.memberId))];
      const id = ids.length === 1 ? ids[0] : "team";
      const name = members.find(m => m.id === id)?.name;
      const text = name && x.text.startsWith(`${name} `) ? x.text.slice(name.length + 1) : x.text;
      if (!by.has(id)) by.set(id, { id, name: name || "Team", lines: [] });
      const same = by.get(id).lines.find(l => l.text === text && !canAllow(x));
      if (same) same.dates.push(x.date); else by.get(id).lines.push({ issue: x, text, dates: [x.date] });
    });
    return [...by.values()].sort((a, b) => (b.id === "team") - (a.id === "team") || a.lines[0].dates[0].localeCompare(b.lines[0].dates[0]));
  };
  const groups = groupsOf(open);
  const line = (l, allowed) => (
    <li key={l.issue.key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="text-sm text-slate-800 flex-1 min-w-[200px]"><span className="font-semibold tabular-nums">{listDates(l.dates)}</span>: {l.text}{allowed && <span className="block text-xs text-slate-600">Allowed: {l.issue.allowed.reason}</span>}</span>
      <span className="flex gap-1.5">{!allowed && canAllow(l.issue) && <button onClick={() => allow(l.issue)} className="btn btn-secondary btn-sm">Mark as OK</button>}<button onClick={() => onOpenDay(l.dates[0])} className="btn btn-secondary btn-sm">Open day</button></span>
    </li>
  );
  const group = (g, allowed) => {
    const all = allowed || expanded.has(g.id), shown = all ? g.lines : g.lines.slice(0, LINES_SHOWN), more = g.lines.length - LINES_SHOWN;
    return (
      <li key={g.id} className="py-2.5 sm:flex sm:gap-4">
        <span className="block sm:w-32 shrink-0 text-sm font-semibold text-slate-900 sm:pt-2 mb-1 sm:mb-0">{g.name}</span>
        <div className="flex-1 min-w-0">
          <ul className="space-y-2">{shown.map(l => line(l, allowed))}</ul>
          {!allowed && more > 0 && <button aria-expanded={all} onClick={() => setExpanded(e => { const n = new Set(e); if (!n.delete(g.id)) n.add(g.id); return n; })} className="btn-link">{all ? "Show fewer" : `Show ${more} more for ${g.name}`}</button>}
        </div>
      </li>
    );
  };
  return (
    <section aria-label="Needs attention">
      <h2 className="panel-title">Needs attention<span className="font-normal text-slate-600 text-sm ml-2">{open.length ? `${groups.length} to look at` : ""}</span></h2>
      {open.length === 0 ? <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5"><CheckCircle2 size={16} className="text-hunter-500" />Every booking from today on follows the rules.</p> : <>
        <ul className="mt-2 border-t border-slate-200 divide-y divide-slate-200">{(showAll ? groups : groups.slice(0, GROUPS_SHOWN)).map(g => group(g))}</ul>
        {groups.length > GROUPS_SHOWN && <button onClick={() => setShowAll(v => !v)} aria-expanded={showAll} className="btn-link">{showAll ? "Show fewer" : `Show all ${groups.length}`}</button>}
      </>}
      {allowed.length > 0 && <div className="mt-1">
        <button onClick={() => setShowAllowed(v => !v)} aria-expanded={showAllowed} className="btn-link">{showAllowed ? "Hide" : "Show"} {allowed.length} you allowed</button>
        {showAllowed && <ul className="border-t border-slate-200 divide-y divide-slate-200">{groupsOf(allowed).map(g => group(g, true))}</ul>}
      </div>}
    </section>
  );
}

function ReportsPanel({ members, requests, updateRequests, labels, settings, onOpenDay, showToast }) {
  const pappr = requests.filter(r => r.status === "pending").sort((a, b) => b.date.localeCompare(a.date));
  const [selAppr, setSelAppr] = useState(new Set());
  const [removingIds, setRemovingIds] = useState(new Set());
  function toggle(fn, id) { fn(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  // Plays the row-collapse exit (200ms) before the actual mutation lands,
  // so approve/reject reads as a considered removal instead of an instant
  // snap-and-jump for the rows still below it.
  function removeWithAnim(ids, mutate) {
    setRemovingIds(prev => new Set([...prev, ...ids]));
    setTimeout(() => {
      mutate();
      setRemovingIds(prev => { const n = new Set(prev); ids.forEach(id => n.delete(id)); return n; });
    }, 200);
  }
  // Approve or reject, then offer an Undo that restores only these requests.
  function decide(ids, patch, message) {
    const idSet = new Set(ids);
    const before = new Map(requests.filter(r => idSet.has(r.id)).map(r => [r.id, r]));
    removeWithAnim(ids, () => {
      updateRequests(rs => rs.map(r => idSet.has(r.id) && r.status === "pending" ? { ...r, ...patch } : r));
      showToast(message, () => updateRequests(rs => rs.map(r => before.get(r.id) || r)));
    });
    setSelAppr(p => new Set([...p].filter(id => !idSet.has(id))));
  }
  const countLabel = n => (n === 1 ? "Request" : `${n} requests`);
  function approve(ids) { decide(ids, { status: "approved", approvedAt: new Date().toISOString() }, `${countLabel(ids.length)} approved`); }
  function reject(ids, reason) { decide(ids, { status: "rejected", rejectedAt: new Date().toISOString(), rejectReason: reason || "" }, `${countLabel(ids.length)} rejected`); }
  return (
    <div className="space-y-5">
      {pappr.length > 0 && (
        <div className="border border-hunter-200 bg-hunter-50 rounded-sm p-3">
          <div className="font-semibold text-hunter-700 mb-2 flex items-center gap-1.5"><Clock size={16} />Pending Leave Approvals ({pappr.length})</div>
          <p className="text-xs text-hunter-600 mb-2">These requests need manager approval — see the reason next to each. Approve to add to calendar or reject to remove.</p>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button onClick={() => approve([...selAppr])} disabled={selAppr.size === 0} className={`btn btn-primary btn-sm ${selAppr.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}><CheckCircle2 size={12} />Approve selected ({selAppr.size})</button>
            <RejectButton label={`Reject selected (${selAppr.size})`} disabled={selAppr.size === 0} className="btn btn-secondary btn-sm" onReject={reason => reject([...selAppr], reason)} />
            <ConfirmButton label="Approve all" confirmLabel={`Yes, approve all ${pappr.length}`} danger={false} className="btn btn-secondary btn-sm" onConfirm={() => approve(pappr.map(r => r.id))} />
          </div>
          <div className="space-y-2">
            {pappr.map(r => {
              const m = members.find(mm => mm.id === r.memberId);
              const approvedThatDay = requests.filter(x => x.date === r.date && isApproved(x) && takesPlace(x, requests));
              const removing = removingIds.has(r.id);
              return (
                <div key={r.id} className="reduced-motion-fade grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]" style={{ gridTemplateRows: removing ? "0fr" : "1fr", opacity: removing ? 0 : 1 }}>
                  <div className="overflow-hidden">
                    <div className="flex items-center gap-2 flex-wrap border border-hunter-100 bg-white rounded-sm p-2 text-sm">
                      <input type="checkbox" checked={selAppr.has(r.id)} onChange={() => toggle(setSelAppr, r.id)} aria-label="Select this request" className="accent-hunter-600 w-5 h-5 m-1" />
                      <div className="flex-1 min-w-[180px]">
                        <div className="font-medium text-slate-700 flex items-center gap-1.5 flex-wrap">{m ? m.name : "Unknown"} — {fmtDate(r.date)} <TypeChip type={r.type} />
                          {r.pendingReason === "keyholder" && <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 flex items-center gap-1"><Key size={10} />Keyholder conflict</span>}
                          {r.pendingReason === "ro" && <span className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-full px-2 py-0.5">RO needs approval</span>}
                        </div>
                        {r.reason && <div className="text-xs text-slate-500">"{r.reason}"</div>}
                        <div className="text-xs text-slate-600">
                          {approvedThatDay.length === 0 ? "No one approved on this day yet" : `Already off (${approvedThatDay.length}/${settings.maxSlotsPerDay}): ${approvedThatDay.map(x => `${members.find(mm => mm.id === x.memberId)?.name || "?"} (${x.type})`).join(", ")}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        <button onClick={() => approve([r.id])} className="btn btn-primary btn-sm "><CheckCircle2 size={12} />Approve</button>
                        <RejectButton label="Reject" className="btn btn-secondary btn-sm" onReject={reason => reject([r.id], reason)} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <AttentionPanel members={members} requests={requests} updateRequests={updateRequests} labels={labels} settings={settings} onOpenDay={onOpenDay} showToast={showToast} />
    </div>
  );
}

// ---------- Month end: the report and the final roster ----------
// A month's report is dealt with once it's exported or marked as done here, or
// its final roster is in.
function reportDone(settings, ym) {
  const roster = settings.rosters?.[ym];
  return settings.reports?.[ym] || (roster && { at: roster.at, how: "roster" }) || null;
}
function reportOverdue(settings) {
  const t = new Date(), next = new Date(t.getFullYear(), t.getMonth() + 1, 1);
  return t.getDate() > REPORT_DAY && !reportDone(settings, `${next.getFullYear()}-${pad(next.getMonth() + 1)}`);
}
function MonthEndPanel({ members, requests, updateRequests, labels, settings, showToast, updateMembers, updateSettings, refresh }) {
  const today = new Date();
  const opts = [-3, -2, -1, 0, 1, 2, 3].map(offset => { const d = new Date(today.getFullYear(), today.getMonth() + offset, 1); return { year: d.getFullYear(), month: d.getMonth(), label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}` }; });
  const NEXT = 4; // next month, the one the report deadline is about
  const [ri, setRi] = useState(NEXT);
  const [exporting, setExporting] = useState(false);
  const rm = opts[ri];
  const rosterKey = `${rm.year}-${pad(rm.month + 1)}`;
  const sent = reportDone(settings, rosterKey);
  const due = REPORT_DAY - today.getDate();
  const late = due < 0;
  const dueText = due > 0 ? `due in ${plural(due, "day")}, by the ${REPORT_DAY}th` : due === 0 ? `due today, the ${REPORT_DAY}th` : `overdue by ${plural(-due, "day")}`;
  function markDone(how) { updateSettings({ reports: { ...(settings.reports || {}), [rosterKey]: { at: new Date().toISOString(), how } } }); }
  function markNotDone() { const reports = { ...(settings.reports || {}) }; delete reports[rosterKey]; updateSettings({ reports }); }
  const ms = `${rm.year}-${pad(rm.month + 1)}`;
  const mr = requests.filter(r => r.date.startsWith(ms)).sort((a, b) => a.date.localeCompare(b.date));
  async function exportXL() {
    setExporting(true);
    try {
      const { downloadReport } = await import("./report"); // only loaded when needed
      const { year, month } = rm;
      const people = members.filter(m => isActive(m, `${ms}-01`) || mr.some(r => r.memberId === m.id));
      const count = (m, t) => memberYearRequests(requests, m.id, t, year).length;
      const balances = people.map(m => {
        const al = alEntitlementOf(m, year);
        const phLeft = usesNewRules(year) ? memberPhLedger(requests, labels, m.id, year)[month].left : (Number(m.phBalance) || 0) - count(m, "PH");
        return [m.name, al, count(m, "AL"), usesNewRules(year) ? alLeftOf(requests, m, year) : al - count(m, "AL"), count(m, "PH"), phLeft, Number(m.cclBalance) || 0, count(m, "CCL"),
          ...PARENTAL_KEYS.flatMap(t => { const total = parentalTotal(m, t), used = parentalTaken(requests, m.id, t); return total ? [total, used, total - used] : [null, null, null]; })];
      });
      // Excel stores dates without a time zone, so build them as UTC midnight.
      const day = d => new Date(`${d.slice(0, 10)}T00:00:00Z`);
      const requestRows = mr.map(r => [day(r.date), DAY_NAMES[(parseDateStr(r.date).getDay() + 6) % 7], members.find(m => m.id === r.memberId)?.name || "Unknown", `${r.type} - ${LEAVE_TYPES[r.type]?.full || ""}`,
        r.status === "pending" ? "Waiting for approval" : r.status === "rejected" ? "Rejected" : "Approved", r.reason || "", r.override ? `Allowed: ${r.override.reason}` : r.rejectReason || "", r.createdAt ? day(toDateStr(new Date(r.createdAt))) : ""]);
      await downloadReport({ year, month, monthName: MONTH_NAMES[month], people, requests: mr.map(r => ({ ...r, noPlace: !takesPlace(r, requests) || isClosedDay(labels, r.date) })), labels: labels.map(l => ({ ...l, isPH: isPHLabel(l.text) })), limit: settings.maxSlotsPerDay, types: LEAVE_TYPES, balances, requestRows });
      markDone("exported");
    } catch (e) { console.error(e); showToast("Couldn't make the report. Please check your connection and try again."); }
    setExporting(false);
  }
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="panel-title">Monthly report</div>
          <div className="relative">
            <select value={ri} onChange={e => setRi(Number(e.target.value))} className="appearance-none border border-slate-200 rounded-sm px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 bg-white text-slate-700">{opts.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
            
          </div>
        </div>
        {(sent || ri === NEXT) && <div className={`text-sm mb-3 rounded-sm border px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 ${sent ? "text-hunter-800 bg-hunter-50 border-hunter-200" : late ? "text-amber-900 bg-amber-50 border-amber-300" : "text-slate-700 bg-slate-50 border-slate-200"}`}>
          {sent ? <CheckCircle2 size={16} className="shrink-0" /> : late ? <AlertTriangle size={16} className="shrink-0" /> : <Clock size={16} className="shrink-0" />}
          <span className="flex-1 min-w-[180px]">{sent ? `${rm.label} ${sent.how === "exported" ? "exported" : sent.how === "roster" ? "final roster uploaded" : "marked as done"} ${fmtTs(sent.at)}` : `${rm.label} report is ${dueText}`}</span>
          {!sent && <button onClick={() => markDone("marked")} className="btn btn-secondary btn-sm">Mark as done</button>}
          {sent && sent.how !== "roster" && <button onClick={markNotDone} className="btn btn-secondary btn-sm">Not done yet</button>}
        </div>}
        <div className="flex justify-end mb-2"><button onClick={exportXL} disabled={exporting} className="btn btn-primary"><Download size={14} />{exporting ? "Preparing…" : `Export ${rm.label} to Excel`}</button></div>
        <div className="max-h-72 overflow-y-auto custom-scrollbar border border-slate-100 rounded-sm">
          {mr.length === 0 ? <div className="text-sm text-slate-600 text-center py-3">No requests yet for {rm.label}.</div> : (
            <div className="space-y-1 p-2">
              {mr.map(r => {
                const m = members.find(mm => mm.id === r.memberId); return (
                  <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
                    <span className="text-slate-600 whitespace-nowrap">{fmtDate(r.date)}</span>
                    <span className="text-slate-700 font-medium whitespace-nowrap">{m ? m.name : "Unknown"}</span>
                    {r.status === "pending" && <Clock size={12} className="text-hunter-400" />}
                    {r.status === "rejected" && <span className="text-[11px] font-semibold text-red-700">Rejected</span>}
                    {r.reason && <span className="text-xs text-slate-600 truncate flex-1">{r.reason}</span>}
                    <TypeChip type={r.type} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <RosterPanel members={members} requests={requests} labels={labels} settings={settings} updateRequests={updateRequests} updateMembers={updateMembers} updateSettings={updateSettings} refresh={refresh} showToast={showToast} />
    </div>
  );
}

// ---------- Final roster upload ----------
const ymLabel = ym => `${MONTH_NAMES[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
const MIN_FILLED = 0.8; // below this the month is still being planned
const plural = (n, word) => `${n} ${word}${n !== 1 ? "s" : ""}`;
function RosterPanel({ members, requests, labels, settings, updateRequests, updateMembers, updateSettings, refresh, showToast }) {
  const [book, setBook] = useState(null); // { file, months, al }
  const [ym, setYm] = useState("");
  const [picked, setPicked] = useState({}); // roster name -> member id, or "skip"
  const [keepAl, setKeepAl] = useState(new Set()); // members whose AL total stays as it is
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const rosters = settings.rosters || {};

  function clear() { setBook(null); setYm(""); setPicked({}); setKeepAl(new Set()); setError(""); }
  async function open(file) {
    if (!file) return;
    clear(); setBusy(true);
    try {
      const { readRoster } = await import("./roster"); // only loaded when needed
      const found = await readRoster(file);
      const ready = found.months.filter(m => m.filled >= MIN_FILLED);
      if (!found.months.length) setError("No roster found in this file. It needs a row of dates for the month, with the names and codes beneath it.");
      else { setBook({ ...found, file: file.name }); setYm((ready.find(m => !rosters[m.ym]) || ready[ready.length - 1] || found.months[0]).ym); }
    } catch (e) { console.error(e); setError("Couldn't read this file. Please save the roster as an Excel workbook (.xlsx) without a password and try again."); }
    setBusy(false);
  }

  const month = book?.months.find(m => m.ym === ym);
  function work(data) {
    const people = data.members.filter(m => isActive(m, `${ym}-01`));
    const auto = matchRosterNames(month.people.map(p => p.name), people);
    const names = month.people.map(p => ({ name: p.name, id: picked[p.name] ?? auto.get(p.name)?.id ?? "", sure: !picked[p.name] && !!auto.get(p.name)?.sure, matched: auto.has(p.name) }));
    const links = new Map(names.filter(n => n.id && n.id !== "skip").map(n => [n.name, n.id]));
    const ids = [...links.values()];
    const year = Number(ym.slice(0, 4));
    const plan = rosterPlan(data.requests, month, links);
    const result = applyRosterPlan(data.requests, plan.changes);
    const totals = new Map(book.al?.year === year && usesNewRules(year) ? book.al.list.map(x => [nameKey(x.name), x.days]) : []);
    const al = names.filter(n => links.has(n.name) && totals.has(nameKey(n.name))).map(n => {
      const m = people.find(p => p.id === n.id);
      return { m, now: alEntitlementOf(m, year), actual: alActualOf(m, year), days: totals.get(nameKey(n.name)) };
    }).filter(x => x.now !== x.days || x.actual !== x.days);
    const alNew = new Map(al.filter(x => !keepAl.has(x.m.id)).map(x => [x.m.id, x.days]));
    const nameFor = new Map([...links].map(([n, id]) => [id, n]));
    const updateMember = m => {
      if (!nameFor.has(m.id)) return m;
      const named = nameKey(m.name) === nameKey(nameFor.get(m.id)) || m.rosterName === nameFor.get(m.id) ? m : { ...m, rosterName: nameFor.get(m.id) };
      return alNew.has(m.id) ? withAlEntitlement(named, year, alNew.get(m.id)) : named;
    };
    const after = people.filter(m => nameFor.has(m.id)).map(old => {
      const m = updateMember(old);
      const taken = {};
      result.requests.forEach(r => { if (r.memberId === m.id && r.date.startsWith(ym) && r.status !== "rejected" && !["OFF", "RO"].includes(r.type) && !SHIFT_CODES.includes(r.type)) taken[r.type] = (taken[r.type] || 0) + 1; });
      return { m, taken, al: alLeftOf(result.requests, m, year), ph: usesNewRules(year) ? memberPhLedger(result.requests, data.labels, m.id, year)[Number(ym.slice(5)) - 1].left : null, over: overBalances(m, result.requests, data.labels, year) };
    });
    return {
      people, names, plan, result, al, updateMember, after,
      unplaced: names.filter(n => !n.id), twice: names.filter(n => links.has(n.name) && ids.filter(id => id === n.id).length > 1),
      missing: people.filter(m => !nameFor.has(m.id)),
      // What the manager saw, to notice a booking changing before they confirm.
      seen: JSON.stringify([plan.changes.map(c => [c.memberId, c.date, c.from.map(r => [r.id, r.type, r.status]), c.to]), al.map(x => [x.m.id, x.now, x.actual])]),
    };
  }
  const view = month ? work({ members, requests, labels }) : null;
  const ready = month && month.filled >= MIN_FILLED;
  const nameOf = id => members.find(m => m.id === id)?.name || "Unknown";
  const people = xs => new Set(xs.map(x => x.memberId)).size;
  // Names it couldn't place stay open, also once chosen; safe matches are folded.
  const unclear = view ? view.names.filter(n => !n.sure && !n.matched) : [], guessed = view ? view.names.filter(n => !n.sure && n.matched) : [];
  const nameRows = names => <>
    <ul className="border-t border-slate-200 divide-y divide-slate-200 text-sm text-slate-800">{names.map(n => (
      <li key={n.name} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="flex-1 min-w-[130px]">{n.name}</span>
        <select aria-label={`${n.name} in the app`} value={n.id} onChange={e => setPicked(p => ({ ...p, [n.name]: e.target.value }))} className={`border rounded-sm px-2 py-1.5 text-sm bg-white ${n.id ? "border-slate-300" : "border-red-400"}`}>
          <option value="" disabled>Choose a person</option>
          {view.people.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          <option value="skip">Leave out</option>
        </select>
      </li>))}</ul>
    <p className="text-xs text-slate-600 mt-1">Saved when you confirm, so you only do this once.</p>
  </>;
  const checks = view ? view.after.filter(x => x.over.length).length + people(view.plan.unknown) + people(view.plan.blanks) + people(view.plan.ignored) + (view.missing.length ? 1 : 0) : 0;

  async function confirm() {
    setBusy(true); setError("");
    const fresh = await refresh();
    if (!fresh) { setError("Couldn't check the latest bookings, so nothing was changed. Please check your connection and try again."); setBusy(false); return; }
    const now = work(fresh);
    if (now.seen !== view.seen) { setError("Some bookings changed while this was open. The list below is up to date now, so please check it again."); setBusy(false); return; }
    const oldMembers = fresh.members.filter(m => now.updateMember(m) !== m).map(m => ({ id: m.id, rosterName: m.rosterName, alEntitlements: m.alEntitlements, alActuals: m.alActuals }));
    const saved = [updateRequests(rs => { const gone = new Set(now.result.before.map(r => r.id)); return [...rs.filter(r => !gone.has(r.id)), ...now.result.put]; })];
    if (oldMembers.length) saved.push(updateMembers(ms => ms.map(now.updateMember)));
    const previous = fresh.settings.rosters?.[ym];
    const entry = { file: book.file, at: new Date().toISOString(), changes: now.plan.changes.length, undo: { before: now.result.before, added: now.result.added, members: oldMembers, previous: previous ? { ...previous, undo: null } : null } };
    updateSettings({ rosters: { ...(fresh.settings.rosters || {}), [ym]: entry } });
    const ok = (await Promise.all(saved)).every(Boolean);
    setBusy(false); clear();
    if (ok) showToast(`${ymLabel(ym)} updated from the final roster`);
  }
  async function undo(key) {
    setBusy(true);
    const fresh = await refresh();
    const entry = fresh?.settings.rosters?.[key];
    if (!entry?.undo) { showToast(fresh ? "This upload can't be undone any more." : "Couldn't undo. Please check your connection and try again."); setBusy(false); return; }
    const old = new Map(entry.undo.members.map(m => [m.id, m]));
    updateRequests(rs => undoRosterRows(rs, entry.undo, fresh.members));
    if (old.size) updateMembers(ms => ms.map(m => old.has(m.id) ? { ...m, rosterName: old.get(m.id).rosterName, alEntitlements: old.get(m.id).alEntitlements, alActuals: old.get(m.id).alActuals } : m));
    const rest = { ...fresh.settings.rosters }; delete rest[key];
    updateSettings({ rosters: entry.undo.previous ? { ...rest, [key]: entry.undo.previous } : rest });
    setBusy(false); showToast(`${ymLabel(key)} is back to how it was`);
  }

  const h = "text-sm font-semibold text-slate-900 mb-1.5";
  const fold = "text-sm font-semibold text-slate-900 py-2.5 border-t border-slate-200 cursor-pointer min-h-[44px]";
  const list = "border-t border-slate-200 divide-y divide-slate-200 text-sm text-slate-800";
  const dates = xs => { const by = new Map(); xs.forEach(x => by.set(x.memberId, [...(by.get(x.memberId) || []), x])); return [...by]; };
  return (
    <section aria-label="Final roster">
      <h2 className="panel-title">Final roster</h2>
      <p className="text-sm text-slate-600 mt-1 mb-3">Upload the finished roster to correct the leave taken that month and everyone's balance. OFF, shifts, {ROSTER_IGNORED.slice(0, -1).join(", ")} and {ROSTER_IGNORED[ROSTER_IGNORED.length - 1]} are ignored. You'll see every change first.</p>
      <input ref={input} type="file" aria-label="Roster file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={e => { open(e.target.files[0]); e.target.value = ""; }} />
      {!book && <button onClick={() => input.current.click()} disabled={busy} className="btn btn-secondary">{busy ? "Working…" : "Choose roster file"}</button>}
      {error && <div role="alert" className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-sm p-2.5">{error}</div>}
      {!book && Object.keys(rosters).length > 0 && <ul className={`${list} mt-3`}>
        {Object.entries(rosters).sort((a, b) => b[0].localeCompare(a[0])).map(([key, x]) => (
          <li key={key} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="flex-1 min-w-[200px]"><span className="font-semibold">{ymLabel(key)}</span>: {plural(x.changes, "change")}, uploaded {fmtTs(x.at)}</span>
            {x.undo && <ConfirmButton label="Undo" confirmLabel="Yes, undo this upload" className="btn btn-secondary btn-sm" disabled={busy} onConfirm={() => undo(key)} />}
          </li>
        ))}
      </ul>}
      {view && <div className="border border-slate-300 rounded-sm p-3 sm:p-4 space-y-5 mt-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-slate-700">Month
            <select value={ym} onChange={e => { setYm(e.target.value); setError(""); }} className="block mt-1 border border-slate-300 rounded-sm px-3 py-2 text-sm bg-white">{book.months.map(m => <option key={m.ym} value={m.ym}>{ymLabel(m.ym)}{m.filled < MIN_FILLED ? " (not filled in)" : rosters[m.ym] ? " (uploaded before)" : ""}</option>)}</select></label>
          <p className="text-sm text-slate-600 flex-1 min-w-[160px] break-words">{book.file}</p>
        </div>
        {ready && <p className="text-sm text-slate-900 bg-hunter-50 border border-hunter-200 rounded-sm px-3 py-2"><span className="font-semibold">{plural(view.plan.changes.length, "change")}</span>{view.al.length > 0 && <>, {plural(view.al.length - view.al.filter(x => keepAl.has(x.m.id)).length, "new AL total")}</>}{unclear.length > 0 && <>, {plural(unclear.length, "name")} to choose</>}{checks > 0 && <>, {plural(checks, "thing")} to look at</>}. Nothing is saved until you press Update.</p>}
        {!ready ? <p className="text-sm text-slate-800">Most of {ymLabel(ym)} is still blank in this file. Upload it again once the month is final.</p> : <>
          {unclear.length > 0 && <div>
            <h3 className={h}>Who are these?</h3>
            {nameRows(unclear)}
          </div>}
          {guessed.length > 0 && <details>
            <summary className={fold}>{plural(guessed.length, "name")} matched by part of the name</summary>
            {nameRows(guessed)}
          </details>}
          {checks > 0 && <div>
            <h3 className={h}>Please check</h3>
            <ul className={list}>
              {view.after.filter(x => x.over.length).map(x => <li key={`o${x.m.id}`} className="py-2"><span className="font-semibold">{x.m.name}</span> will have {x.over.join(", ")}. It will still be recorded.</li>)}
              {dates(view.plan.unknown).map(([id, xs]) => <li key={`u${id}`} className="py-2"><span className="font-semibold">{nameOf(id)}</span>: code not recognised, so left as it is: {xs.map(x => `${x.code} on ${fmtDate(x.date)}`).join(", ")}.</li>)}
              {dates(view.plan.blanks).map(([id, xs]) => <li key={`b${id}`} className="py-2"><span className="font-semibold">{nameOf(id)}</span>: blank on the roster, so left as it is: {listDates(xs.map(x => x.date))}.</li>)}
              {dates(view.plan.ignored).map(([id, xs]) => <li key={`s${id}`} className="py-2"><span className="font-semibold">{nameOf(id)}</span>: {xs.map(x => `${fmtDate(x.date)} is ${x.code} on the roster and stays ${x.type}`).join(", ")}.</li>)}
              {view.missing.length > 0 && <li className="py-2">Not on this roster, so not changed: {view.missing.map(m => m.name).join(", ")}.</li>}
            </ul>
          </div>}
          <div>
            <h3 className={h}>{view.plan.changes.length ? plural(view.plan.changes.length, "change") : "No changes: the app already matches this roster"}</h3>
            {view.plan.changes.length > 0 && <ul className={`${list} max-h-[420px] overflow-y-auto custom-scrollbar`}>{dates(view.plan.changes).map(([id, xs]) => (
              <li key={id} className="py-2 sm:flex sm:gap-3">
                <span className="font-semibold sm:w-36 shrink-0 block">{nameOf(id)}</span>
                <ul className="space-y-1 mt-1 sm:mt-0">{xs.map(c => (
                  <li key={c.date} className="flex flex-wrap items-center gap-1.5">
                    <span className="w-14 tabular-nums text-slate-600">{fmtDate(c.date)}</span>
                    {c.from.length ? c.from.map(r => <TypeChip key={r.id} type={r.type}>{r.status === "pending" ? " waiting" : ""}</TypeChip>) : <span className="text-slate-600">Nothing booked</span>}
                    <span aria-label="becomes">→</span>
                    {c.to ? <TypeChip type={c.to} /> : <span>not taken, roster says {c.code}</span>}
                  </li>))}</ul>
              </li>))}</ul>}
          </div>
          {view.al.length > 0 && <details>
            <summary className={fold}>AL entitlement: {view.al.length === 1 ? "1 person is" : `${view.al.length} people are`} different from your file</summary>
            <p className="text-xs text-slate-600 mb-1">From "{book.al.sheet}" in your file. Untick anyone who should stay as they are.</p>
            <ul className={list}>{view.al.map(x => (
              <li key={x.m.id}><label className="py-2 flex items-center gap-2.5 min-h-[44px]">
                <input type="checkbox" checked={!keepAl.has(x.m.id)} onChange={() => setKeepAl(s => { const n = new Set(s); if (!n.delete(x.m.id)) n.add(x.m.id); return n; })} className="accent-hunter-700 w-4 h-4" />
                <span className="flex-1">{x.m.name}</span>
                <span className="tabular-nums">{x.now}{x.actual !== x.now ? ` (Actual ${x.actual})` : ""} → <span className="font-semibold">{x.days} days</span></span>
              </label></li>))}</ul>
          </details>}
          <details>
            <summary className={fold}>Leave taken and balances after the update</summary>
            <table className="w-full text-sm text-slate-800">
              <thead><tr className="text-left text-xs text-slate-600 border-b border-slate-300"><th className="py-1.5 pr-2 font-medium">Name</th><th className="py-1.5 pr-2 font-medium">Taken in {MONTH_NAMES[Number(ym.slice(5)) - 1].slice(0, 3)}</th><th className="py-1.5 pr-2 font-medium text-right">AL left</th><th className="py-1.5 font-medium text-right">PH left</th></tr></thead>
              <tbody className="divide-y divide-slate-200">{view.after.map(x => (
                <tr key={x.m.id}><td className="py-1.5 pr-2 font-semibold">{x.m.name}</td><td className="py-1.5 pr-2">{Object.entries(x.taken).map(([t, n]) => `${n} ${t}`).join(", ") || "None"}</td><td className={`py-1.5 pr-2 text-right tabular-nums ${x.al < 0 ? "text-red-700 font-semibold" : ""}`}>{x.al}</td><td className="py-1.5 text-right tabular-nums">{x.ph ?? "-"}</td></tr>))}</tbody>
            </table>
            <p className="text-xs text-slate-600 mt-1">AL left also takes off AL already booked for later in the year.</p>
          </details>
          {view.unplaced.length > 0 && <p className="text-sm text-red-700">Choose who {view.unplaced.map(n => n.name).join(", ")} {view.unplaced.length > 1 ? "are" : "is"} before you confirm.</p>}
          {view.twice.length > 0 && <p className="text-sm text-red-700">{view.twice.map(n => n.name).join(" and ")} are matched to the same person.</p>}
        </>}
        <div className="sticky bottom-0 -mx-3 sm:-mx-4 -mb-3 sm:-mb-4 px-3 sm:px-4 py-3 bg-white border-t border-slate-300 flex flex-wrap gap-2">
          {ready && <button onClick={confirm} disabled={busy || view.unplaced.length > 0 || view.twice.length > 0} className="btn btn-primary disabled:opacity-40 disabled:cursor-not-allowed">{busy ? "Working…" : `Update ${ymLabel(ym)}`}</button>}
          <button onClick={clear} disabled={busy} className="btn btn-secondary">Cancel</button>
        </div>
      </div>}
    </section>
  );
}

// ---------- Team Members ----------
const TEAM_GRID = "md:grid-cols-[minmax(110px,1fr)_170px_36px_36px_36px_36px_minmax(170px,1.5fr)_20px] gap-x-4 items-center";
// Records the last day of someone who is leaving. Their history stays; only
// bookings after that day go, which frees those places for the team.
function LeavingForm({ member, requests, onSave, onCancel }) {
  const [last, setLast] = useState(todayStr());
  const later = requests.filter(r => r.memberId === member.id && r.date > last && r.status !== "rejected").length;
  return (
    <div className="mt-3 bg-white border border-slate-300 rounded-sm p-3 flex flex-wrap items-end gap-3">
      <label className="text-xs font-medium text-slate-700">Last day of work<input type="date" value={last} onChange={e => setLast(e.target.value)} className="block mt-1 border border-slate-300 rounded-sm px-3 py-2 text-sm" /></label>
      <p className="text-sm text-slate-700 flex-1 min-w-[200px]">{later ? `${later} booking${later !== 1 ? "s" : ""} after this day will be removed. ` : ""}All leave up to this day is kept.</p>
      <div className="flex gap-2"><button onClick={onCancel} className="btn btn-secondary btn-sm">Cancel</button><button onClick={() => onSave(last)} disabled={!last} className="btn btn-primary btn-sm">Save last day</button></div>
    </div>
  );
}
function TeamPanel({ allMembers, updateMembers, requests, updateRequests, cclUsed, currentYear, labels, showToast }) {
  const [newName, setNewName] = useState("");
  const [newAl, setNewAl] = useState(14);
  const [openId, setOpenId] = useState(null);
  const [byAl, setByAl] = useState(false);
  const [leavingId, setLeavingId] = useState(null);
  const [showLeft, setShowLeft] = useState(false);
  const members = allMembers.filter(m => isActive(m));
  const gone = allMembers.filter(m => !isActive(m)).sort((a, b) => b.leftOn.localeCompare(a.leftOn));
  function addMember() {
    if (!newName.trim()) return;
    const nowYM = new Date().getFullYear() + "-" + pad(new Date().getMonth() + 1);
    const phCount = [...phKinds(labels)].filter(([d, k]) => k === "earn" && d >= nowYM + "-01").length;
    const al = Number(newAl) || 0;
    const m = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: newName.trim(), alBalance: al, phBalance: phCount, cclBalance: 0, alActual: al, phActual: phCount, isKeyholder: false, passcode: starterCode(), mustChangeCode: true, order: allMembers.length, ...(newRules ? { alEntitlements: { [currentYear]: al } } : {}) };
    updateMembers(ms => [...ms, m]); setNewName(""); setNewAl(DEFAULT_AL_ENTITLEMENT);
    if (showToast) showToast(`${newName.trim()} added`);
  }
  // `currentYear` here is the year being planned. From 2027 the AL figures
  // are stored per year, so last year's numbers don't carry over.
  const newRules = usesNewRules(currentYear);
  function setYearField(m, key, v) { return { ...m, [key]: { ...(m[key] || {}), [currentYear]: Number(v) || 0 } }; }
  function updateAlBal(id, v) { updateMembers(ms => ms.map(m => m.id !== id ? m : newRules ? setYearField(m, "alEntitlements", v) : { ...m, alBalance: Number(v) || 0 })); }
  function updatePhBal(id, v) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, phBalance: Number(v) || 0 } : m)); }
  function updateCclBal(id, v) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, cclBalance: Number(v) || 0 } : m)); }
  function updateParental(id, patch) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, ...patch } : m)); }
  function updateAlActual(id, v) { updateMembers(ms => ms.map(m => m.id !== id ? m : newRules ? setYearField(m, "alActuals", v) : { ...m, alActual: Number(v) || 0 })); }
  function updatePhActual(id, v) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, phActual: Number(v) || 0 } : m)); }
  function plannedAhead(memberId, type) { return plannedAheadCount(requests, memberId, type, currentYear); }
  function phActualOf(m) { return Number(m.phActual ?? m.phBalance) || 0; }
  const planMonth = firstUnlockedMonth();
  const planMonthIdx = planMonth.year === currentYear ? planMonth.month : 0;
  function toggleKH(id) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, isKeyholder: !m.isKeyholder } : m)); }
  function giveCodes(ids) { updateMembers(ms => ms.map(m => ids.includes(m.id) ? { ...m, passcode: starterCode(), mustChangeCode: true } : m)); }
  function markLeft(member, last) {
    const later = requests.filter(r => r.memberId === member.id && r.date > last);
    const ids = new Set(later.map(r => r.id));
    updateMembers(ms => ms.map(m => m.id === member.id ? { ...m, leftOn: last } : m));
    if (later.length) updateRequests(rs => rs.filter(r => !ids.has(r.id)));
    setLeavingId(null);
    showToast(`${member.name}'s last day is ${fmtDate(last)}`, () => {
      updateMembers(ms => ms.map(m => m.id === member.id ? { ...m, leftOn: null } : m));
      if (later.length) updateRequests(rs => [...rs, ...later]);
    });
  }
  function bringBack(id) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, leftOn: null } : m)); }
  function deleteForGood(member) {
    const theirs = requests.filter(r => r.memberId === member.id);
    updateMembers(ms => ms.filter(m => m.id !== member.id));
    updateRequests(rs => rs.filter(r => r.memberId !== member.id));
    showToast(`${member.name} deleted`, () => {
      updateMembers(ms => [...ms, member].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
      updateRequests(rs => [...rs, ...theirs]);
    });
  }
  function moveMember(id, dir) {
    const i = members.findIndex(m => m.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= members.length) return;
    const next = [...members];
    [next[i], next[j]] = [next[j], next[i]];
    // Renumber `order` to match the new array position. Reordering alone
    // doesn't change any member's *content*, and saveTable only persists
    // rows whose serialized data actually changed -- without a stored
    // order field, a pure array-position swap never gets written, so the
    // next load falls back to Postgres's unspecified row order and the
    // rearrangement silently reverts.
    const pos = new Map([...next, ...gone].map((m, idx) => [m.id, idx]));
    updateMembers(ms => ms.map(m => ({ ...m, order: pos.get(m.id) ?? m.order })).sort((a, b) => a.order - b.order));
  }
  const noCode = members.filter(m => !m.passcode);
  const rows = members.map(m => { const b = memberBalances(m, requests, labels, currentYear); return { m, b, flags: [...(m.leftOn ? [{ text: `Last day ${fmtDate(m.leftOn)}` }] : []), ...balanceFlags(b)], code: m.mustChangeCode ? <span key="code" className="text-xs text-slate-700">Starter code <b className="tracking-widest text-slate-900 text-sm">{m.passcode}</b></span> : null }; });
  const flagged = rows.filter(r => r.flags.length).length;
  if (byAl) rows.sort((x, y) => y.b.alLeft - x.b.alLeft);
  const inp = "border border-slate-200 rounded-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 w-16";
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 flex-wrap">
        <h2 className="panel-title">Team, {currentYear}<span className="font-normal text-slate-600 text-sm ml-2">{members.length} people{flagged ? `, ${flagged} to check` : ""}</span></h2>
        <button onClick={() => setByAl(v => !v)} aria-pressed={byAl} className="btn-link">{byAl ? "Back to team order" : "Sort by AL left"}</button>
      </div>
      {noCode.length > 0 && (
        <div className="mb-3 text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-sm p-3 flex items-center justify-between gap-3 flex-wrap">
          <span>{noCode.length} team member{noCode.length !== 1 ? "s have" : " has"} no passcode and can't request leave yet: {noCode.map(m => m.name).join(", ")}.</span>
          <button onClick={() => giveCodes(noCode.map(m => m.id))} className="btn btn-primary btn-sm">Give starter codes</button>
        </div>
      )}
      <div className="border-t border-slate-200 divide-y divide-slate-200">
        <div className={`hidden md:grid ${TEAM_GRID} px-2 py-1.5 text-xs text-slate-600`} aria-hidden="true"><span>Name</span><span>Annual leave left</span><span>PH</span><span>CCL</span><span>PL</span><span>SPL</span><span>To check</span><span></span></div>
        {rows.map(({ m, b, flags, code }) => {
          const i = members.findIndex(x => x.id === m.id);
          const open = openId === m.id;
          const cu = cclUsed(m.id, currentYear);
          const cr = newRules ? Math.max(memberCclLedger(requests, m, currentYear)[planMonthIdx].left, 0) : Math.max((m.cclBalance || 0) - cu, 0);
          // Remaining = what's actually left (Actual balance) minus what's
          // already sitting in the future pipeline (approved or pending in
          // months not yet locked) -- this is the number staff see when
          // deciding whether they can request more AL/PH ahead.
          const alPlanned = plannedAhead(m.id, "AL"); const phPlanned = plannedAhead(m.id, "PH");
          const alActual = alActualOf(m, currentYear); const phActual = phActualOf(m);
          const alRemaining = alLeftOf(requests, m, currentYear); const phRemaining = phActual - phPlanned;
          const alOver = alRemaining < 0; const phOver = phRemaining < 0;
          const util = newRules ? alUtilization(requests, m, currentYear) : null;
          const phRow = newRules ? memberPhLedger(requests, labels, m.id, currentYear)[planMonthIdx] : null;
          return (
            <div key={m.id}>
              <button onClick={() => setOpenId(open ? null : m.id)} aria-expanded={open} className={`w-full text-left px-2 py-2.5 min-h-[48px] hover:bg-slate-50 transition flex flex-wrap gap-y-1 md:grid ${TEAM_GRID} ${open ? "bg-slate-50" : ""}`}>
                <span className="font-semibold text-slate-800 text-[15px] flex items-center gap-1.5 min-w-0 flex-1 md:flex-none"><span className="truncate">{m.name}</span>{m.isKeyholder && <Key size={14} className="text-amber-600 shrink-0" aria-label="Keyholder" />}{!m.passcode && <Unlock size={14} className="text-amber-700 shrink-0" aria-label="No passcode" />}</span>
                <span className="hidden md:flex items-center gap-2 text-sm text-slate-700 tabular-nums"><span className="w-[72px]"><b className="font-semibold text-slate-900">{b.alLeft}</b> of {b.alTotal}</span><span className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden"><span className="block h-full" style={{ width: `${Math.max(0, Math.min(100, (b.alLeft / Math.max(b.alTotal, 1)) * 100))}%`, backgroundColor: LEAVE_TYPES.AL.dot }}></span></span></span>
                {[b.ph, b.hasCcl ? b.ccl : null, ...PARENTAL_KEYS.map(t => b.parental?.types.find(x => x.type === t)?.left ?? null)].map((n, k) => <span key={k} className={`hidden md:block text-sm tabular-nums ${n === null ? "text-slate-600" : "text-slate-900 font-semibold"}`}>{n === null ? "–" : n}</span>)}
                <span className="hidden md:flex flex-wrap gap-x-3">{code}{flags.map(f => <Flag key={f.text} {...f} />)}</span>
                <ChevronDown size={16} className={`text-slate-500 transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
                <span className="md:hidden w-full flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 tabular-nums">
                  {[["AL", b.alLeft], ["PH", b.ph], b.hasCcl && ["CCL", b.ccl], ...(b.parental?.types || []).map(t => [t.type, t.left])].filter(Boolean).map(([t, n]) => <span key={t} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: LEAVE_TYPES[t].dot }}></span>{t} <b className="font-semibold text-slate-900">{n}</b></span>)}
                </span>
                {(code || flags.length > 0) && <span className="md:hidden w-full flex flex-wrap gap-x-3">{code}{flags.map(f => <Flag key={f.text} {...f} />)}</span>}
              </button>
              {open && <div className="px-2 sm:px-4 pt-2 pb-4 bg-slate-50">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => moveMember(m.id, -1)} disabled={i === 0} aria-label={`Move ${m.name} up`} className="btn btn-secondary btn-sm w-9 px-0"><ChevronUp size={14} /></button>
                  <button onClick={() => moveMember(m.id, 1)} disabled={i === members.length - 1} aria-label={`Move ${m.name} down`} className="btn btn-secondary btn-sm w-9 px-0"><ChevronDown size={14} /></button>
                </div>
                <div className="flex-1 text-xs text-slate-600"><span className="hidden sm:inline">Move up or down the list</span></div>
                <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                  <input type="checkbox" checked={!!m.isKeyholder} onChange={() => toggleKH(m.id)} className="accent-hunter-700" /><Key size={12} className={m.isKeyholder ? "text-amber-500" : "text-slate-300"} /> Keyholder
                </label>
                <span className={`text-xs flex items-center gap-1 ${m.passcode ? "text-green-600" : "text-slate-600"}`}>{m.passcode ? <Lock size={12} /> : <Unlock size={12} />}{m.mustChangeCode ? <>starter code <strong className="tracking-widest text-slate-800">{m.passcode}</strong></> : m.passcode ? "code set" : "no code"}</span>
                {m.passcode && <ConfirmButton label="Reset code" confirmLabel="Yes, give a new starter code" className="btn btn-secondary btn-sm" onConfirm={() => giveCodes([m.id])} />}
{m.leftOn
                  ? <button onClick={() => bringBack(m.id)} className="btn btn-secondary btn-sm">Cancel last day</button>
                  : <button onClick={() => setLeavingId(leavingId === m.id ? null : m.id)} aria-expanded={leavingId === m.id} className="btn btn-secondary btn-sm"><LogOut size={13} />Leaving</button>}
              </div>
              {leavingId === m.id && <LeavingForm member={m} requests={requests} onSave={last => markLeft(m, last)} onCancel={() => setLeavingId(null)} />}
              <div className="bg-white border border-slate-200 rounded-sm overflow-hidden mt-2">
                <div className="grid grid-cols-[40px_60px_60px_64px_1fr] gap-x-2 px-2 py-1 bg-slate-50 text-xs text-slate-600 ">
                  <span></span>{newRules ? <span title={`Yearly AL entitlement for ${currentYear} (default ${DEFAULT_AL_ENTITLEMENT})`}>Entitled</span> : <span title="Initial Allocation">Initial</span>}<span>Actual</span><span>Ahead</span><span>Left</span>
                </div>
                <div className="grid grid-cols-[40px_60px_60px_64px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 ">
                  <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.AL.dot }}></span>AL</span>
                  <input type="number" min="0" aria-label={`${m.name} AL ${newRules ? `entitlement ${currentYear}` : "initial allocation"}`} value={alEntitlementOf(m, currentYear)} onChange={e => updateAlBal(m.id, e.target.value)} className={inp} title={newRules ? `Yearly AL entitlement for ${currentYear}` : "Initial Allocation — the target staff plan against"} />
                  <input type="number" min="0" aria-label={`${m.name} AL actual`} value={alActual} onChange={e => updateAlActual(m.id, e.target.value)} className={inp} title="Actual balance — your own running number, unaffected by planning" />
                  <span className={alOver ? "text-red-500 font-semibold" : "text-slate-600"} title="Approved or pending AL in months not yet locked">{alPlanned}</span>
                  <span className={alOver ? "text-red-500 font-semibold" : "text-hunter-700 font-medium"}>{alRemaining} left{alOver && <span className="ml-1 text-red-500 font-semibold">· over-plotted</span>}</span>
                </div>
                {newRules && (
                  <div className="px-2 py-1 text-[11px] text-slate-600 border-t border-slate-100 ">
                    Applied {util.applied} of {util.entitlement} ({util.pct}%) · {util.h1Behind
                      ? <span>{util.h1} of {util.h1Target} booked for Jan–Jun</span>
                      : <span className="text-hunter-700">Jan–Jun target met ({util.h1}/{util.h1Target})</span>}
                  </div>
                )}
                {newRules ? (
                  <div className="grid grid-cols-[44px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 ">
                    <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.PH.dot }}></span>PH</span>
                    <span className={phRow.shortfall > 0 ? "text-red-500 font-semibold" : phRow.left >= PH_MAX_HELD ? "text-amber-700 font-semibold" : "text-slate-600"}>
                      Automatic · {phRow.shortfall > 0 ? `${phRow.shortfall} over in ${MONTH_NAMES[planMonthIdx]}` : `${phRow.left} available in ${MONTH_NAMES[planMonthIdx]}`}{phRow.left >= PH_MAX_HELD ? ` (at the ${PH_MAX_HELD} max)` : ""}
                    </span>
                  </div>
                ) : (
                <div className="grid grid-cols-[40px_60px_60px_64px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 ">
                  <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.PH.dot }}></span>PH</span>
                  <input type="number" value={m.phBalance || 0} onChange={e => updatePhBal(m.id, e.target.value)} className={inp} title="Initial Allocation — the target staff plan against" />
                  <input type="number" value={phActualOf(m)} onChange={e => updatePhActual(m.id, e.target.value)} className={inp} title="Actual balance — your own running number, unaffected by planning" />
                  <span className={phOver ? "text-red-500 font-semibold" : "text-slate-600"} title="Approved or pending PH in months not yet locked">{phPlanned}</span>
                  <span className={phOver ? "text-red-500 font-semibold" : "text-hunter-700 font-medium"}>{phRemaining} left{phOver && <span className="ml-1 text-red-500 font-semibold">· over-plotted</span>}</span>
                </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs mt-3">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.dot }}></span>
                <span className="text-slate-600 font-medium">CCL:</span>
                <input type="number" value={m.cclBalance || 0} onChange={e => updateCclBal(m.id, e.target.value)} className={inp} />
                {(m.cclBalance || 0) > 0 ? <span className="text-slate-700 font-medium">{cr} {newRules ? `available in ${MONTH_NAMES[planMonthIdx]} (of ${m.cclBalance || 0} a year)` : "left"}</span> : <span className="text-slate-600">days a year. Leave at 0 if not eligible.</span>}
              </div>
              <div className="flex items-center gap-x-4 gap-y-2 text-xs mt-2 flex-wrap">
                {PARENTAL_KEYS.map(t => (
                  <label key={t} className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES[t].dot }}></span>{t} days:
                    <input type="number" min="0" aria-label={`${LEAVE_TYPES[t].full} days for ${m.name}`} value={parentalTotal(m, t)} onChange={e => updateParental(m.id, { [PARENTAL_FIELDS[t]]: Math.max(0, Number(e.target.value) || 0) })} className={inp} />
                    {parentalTotal(m, t) > 0 && <span className="text-slate-600 font-normal">{Math.max(parentalTotal(m, t) - parentalTaken(requests, m.id, t), 0)} left</span>}
                  </label>
                ))}
              </div>
              {parentalTypesOf(m).length > 0 ? <div className="flex items-center gap-1.5 text-xs text-slate-700 mt-2 flex-wrap">
                PL and SPL can be used from
                <input type="date" aria-label={`PL and SPL start for ${m.name}`} value={m.gplStart || ""} onChange={e => updateParental(m.id, { gplStart: e.target.value || null })} className="border border-slate-200 rounded-sm px-1.5 py-1 text-xs" />
                to
                <input type="date" aria-label={`PL and SPL end for ${m.name}`} value={m.gplEnd || ""} onChange={e => updateParental(m.id, { gplEnd: e.target.value || null })} className="border border-slate-200 rounded-sm px-1.5 py-1 text-xs" />
              </div> : <p className="text-xs text-slate-600 mt-1">Paternity and Shared Parental Leave, in working days: 1 week is 5 days. Leave at 0 if not eligible.</p>}
              </div>}
            </div>
          );
        })}
        {members.length === 0 && <div className="text-sm text-slate-600 text-center py-3">No team members yet.</div>}
      </div>
      {gone.length > 0 && <div className="border-t border-slate-200 pt-1">
        <button onClick={() => setShowLeft(v => !v)} aria-expanded={showLeft} className="btn-link">{showLeft ? "Hide" : "Show"} {gone.length} who {gone.length === 1 ? "has" : "have"} left</button>
        {showLeft && <ul className="divide-y divide-slate-200 border-t border-slate-200">{gone.map(m => {
          const n = requests.filter(r => r.memberId === m.id).length;
          return (
            <li key={m.id} className="px-2 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-semibold text-slate-800 text-[15px]">{m.name}</span>
              <span className="text-sm text-slate-600 flex-1">Left {fmtDate(m.leftOn)} {m.leftOn.slice(0, 4)}, {n} record{n !== 1 ? "s" : ""} kept</span>
              <span className="flex gap-2"><button onClick={() => bringBack(m.id)} className="btn btn-secondary btn-sm">Bring back</button>
                <ConfirmButton label="Delete" confirmLabel={`Yes, delete all ${n} record${n !== 1 ? "s" : ""}`} className="btn btn-danger btn-sm" onConfirm={() => deleteForGood(m)} /></span>
            </li>
          );
        })}</ul>}
      </div>}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
        <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && addMember()} placeholder="New team member name" maxLength={60} className="flex-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" />
        <div className="flex items-center gap-1"><span className="text-xs text-slate-600">AL</span><input type="number" value={newAl} onChange={e => setNewAl(e.target.value)} className="w-16 border border-slate-200 rounded-sm px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" /></div>
        <button onClick={addMember} className="btn btn-primary"><Plus size={14} />Add</button>
      </div>
      {newRules ? (
        <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
          AL: everyone is entitled to {DEFAULT_AL_ENTITLEMENT} days in {currentYear} unless you change it above, and should have used {Math.round(AL_H1_TARGET * 100)}% by 30 June.
          PH: earned automatically, one per public holiday labelled on the calendar (Calendar Labels starting "PH"). Each can be used from the 1st of its month and carries forward until used; nobody holds more than {PH_MAX_HELD} — a holiday earned at {PH_MAX_HELD} is lost.
          CCL: the yearly number above is earned through the year (6 days = 1 every two months, from Jan) and carries forward until used; it can't be taken in advance.
        </p>
      ) : (
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-600 flex-1">PH balance is set to remaining PH days in the year (based on PH labels from this month onwards) when a member is added.</p>
        <ConfirmButton
          label="Reset all PH to 10"
          confirmLabel="Yes, reset all"
          className="btn btn-secondary btn-sm"
          onConfirm={() => updateMembers(ms => ms.map(m => ({ ...m, phBalance: 10 })))}
        />
      </div>
      )}
    </div>
  );
}

// ---------- Calendar Labels ----------
function LabelsPanel({ labels, updateLabels }) {
  const [labelDate, setLabelDate] = useState(todayStr());
  const [labelText, setLabelText] = useState("");
  const isph = isPHLabel(labelText);
  const kinds = phKinds(labels);
  const phYears = [...new Set([...kinds.keys()].map(d => Number(d.slice(0, 4))))].filter(usesNewRules).sort();
  function addLabel() {
    if (!labelText.trim() || !labelDate) return;
    const text = labelText.trim();
    updateLabels(ls => [...ls, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: labelDate, text }]);
    // PH balance is not auto-incremented by labels — managed via entitlement per member
    setLabelText("");
  }
  function removeLabel(id) {
    updateLabels(ls => ls.filter(l => l.id !== id));
    // PH balance is not auto-decremented by label removal
  }
  const cls = "w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200";
  return (
    <div>
      <div className="panel-title mb-1">Calendar Labels</div>
      <p className="text-xs text-slate-600 mb-3">Labels starting with the word <span className="font-medium">"PH"</span> (e.g. "PH - Christmas Day") are Public Holidays — they appear highlighted on the calendar, and from {RULES_FROM_YEAR} each one gives everyone a PH day unless you choose otherwise below. All other labels are Event labels.</p>
      {phYears.length > 0 && <p className="text-sm text-slate-800 bg-hunter-50 border border-hunter-200 rounded-sm px-3 py-2 mb-3">{phYears.map(y => `${y}: ${phDaysEarned(labels, y)} PH days for each person`).join(". ")}.</p>}
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-600">Date</label><input type="date" value={labelDate} onChange={e => setLabelDate(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[160px]">
          <label className="text-xs font-medium text-slate-600">Label text</label>
          <input value={labelText} onChange={e => setLabelText(e.target.value)} placeholder='e.g. "PH - Christmas Day" or "Stocktake"' className={cls} />
          {labelText.trim() && <div className="mt-1 text-xs px-2 py-1 rounded inline-flex items-center gap-1.5 font-medium" style={{ backgroundColor: getLabelColor(labelText), color: getLabelInk(labelText) }}>{isph ? "Public Holiday label" : "Event label"}</div>}
        </div>
        <button onClick={addLabel} className="btn btn-primary"><Plus size={14} />Add</button>
      </div>
      <div className="space-y-1 max-h-[480px] overflow-y-auto custom-scrollbar">
        {[...labels].sort((a, b) => a.date.localeCompare(b.date)).map(l => (
          <div key={l.id} className="flex flex-wrap items-center justify-between text-sm border-b border-slate-100 py-1.5 gap-2">
            <span className="text-slate-600 whitespace-nowrap">{fmtDate(l.date)}</span>
            <span className="flex items-center gap-1.5 flex-1 min-w-[140px] ml-1">
              <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>
              <span className="text-slate-700 truncate">{l.text}</span>
            </span>
            {kinds.has(l.date) && isPHLabel(l.text) && <select aria-label={`PH day for ${l.text}`} value={kinds.get(l.date)} onChange={e => { const ph = e.target.value; updateLabels(ls => ls.map(x => x.date === l.date && isPHLabel(x.text) ? { ...x, ph } : x)); }} className="border border-slate-200 rounded-sm px-2 py-1.5 text-xs">{Object.entries(PH_KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}
            <button onClick={() => removeLabel(l.id)} className="btn btn-danger btn-sm">Remove</button>
          </div>
        ))}
        {labels.length === 0 && <div className="text-sm text-slate-600 text-center py-3">No labels added yet.</div>}
      </div>
    </div>
  );
}

// ---------- Locked Dates ----------
function LockedDatesPanel({ lockedRanges, updateLockedRanges }) {
  const [start, setStart] = useState(todayStr()); const [end, setEnd] = useState(todayStr()); const [label, setLabel] = useState(""); const [error, setError] = useState("");
  const cls = "w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200";
  function addRange() {
    setError("");
    if (!start || !end) { setError("Please select both dates."); return; }
    if (parseDateStr(end) < parseDateStr(start)) { setError("End must be on or after start."); return; }
    updateLockedRanges(rs => [...rs, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, start, end, label: label.trim() }]);
    setLabel("");
  }
  return (
    <div>
      <div className="panel-title mb-3">Locked Dates</div>
      <p className="text-xs text-slate-600 mb-3">Lock specific dates to prevent leave requests. Locked dates appear greyed out on the calendar.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-600">Start date</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className={cls} /></div>
        <div><label className="text-xs font-medium text-slate-600">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[140px]"><label className="text-xs font-medium text-slate-600">Reason (optional)</label><input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Year-end sale period" className={cls} /></div>
        <button onClick={addRange} className="btn btn-primary"><Lock size={14} />Lock</button>
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm p-2 mb-3">{error}</div>}
      <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
        {[...lockedRanges].sort((a, b) => a.start.localeCompare(b.start)).map(r => {
          const count = dateRangeArr(r.start, r.end).length;
          return (
            <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
              <span className="text-slate-600 whitespace-nowrap flex items-center gap-1"><Lock size={12} className="text-slate-600" />{r.start === r.end ? fmtDate(r.start) : `${fmtDate(r.start)} → ${fmtDate(r.end)}`}</span>
              <span className="text-xs text-slate-600">{count} day{count !== 1 ? "s" : ""}</span>
              {r.label && <span className="text-slate-700 flex-1 truncate">{r.label}</span>}
              <button onClick={() => updateLockedRanges(rs => rs.filter(x => x.id !== r.id))} className="btn btn-danger btn-sm">Remove</button>
            </div>
          );
        })}
        {lockedRanges.length === 0 && <div className="text-sm text-slate-600 text-center py-3">No manually locked dates.</div>}
      </div>
    </div>
  );
}

// ---------- Settings ----------
function SettingsPanel({ settings, updateSettings }) {
  const [pw, setPw] = useState("");
  const cls = "border border-slate-200 rounded-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200";
  return (
    <div>
      <div className="panel-title mb-3">Settings</div>
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-slate-600">Daily leave limit (staff on leave per day, pending or approved, A/C shifts not counted). Once reached, the day greys out and takes no more requests:</label>
        <input type="number" min="1" value={settings.maxSlotsPerDay} onChange={e => updateSettings({ maxSlotsPerDay: Math.max(1, Number(e.target.value) || 1) })} className={`${cls} w-20`} />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-sm text-slate-600">Change manager password:</label>
        <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" className={`${cls} flex-1 min-w-[140px]`} />
        <button onClick={() => { if (pw.trim()) { updateSettings({ managerPassword: pw.trim() }); setPw(""); } }} className="btn btn-primary">Update</button>
      </div>
      <p className="text-xs text-slate-600 mt-4">Auto-lock: months lock from the {LOCK_DAY}th of the prior month. Report: next month due by the {REPORT_DAY}th. Use Locked Dates tab for specific date blocking.</p>
    </div>
  );
}

// ---------- All Requests ----------
function LogPanel({ members, requests, updateRequests, planYear, labels, refresh, showToast }) {
  const years = [...new Set([...requests.map(r => Number(r.date.slice(0, 4))), planYear])].sort((a, b) => b - a);
  const [year, setYear] = useState(planYear);
  const [editingRequest, setEditingRequest] = useState(null);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [staffFilter, setStaffFilter] = useState("");

  function handleSaveEdit(updated) {
    applyEdits(updateRequests, updated, true);
    setEditingRequest(null);
  }

  const yearRequests = requests.filter(r => r.date.startsWith(String(year)));
  const typeCounts = {};
  yearRequests.forEach(r => { typeCounts[r.type] = (typeCounts[r.type] || 0) + 1; });

  const rows = yearRequests
    .filter(r => typeFilter === "ALL" || r.type === typeFilter)
    .filter(r => !staffFilter || (members.find(m => m.id === r.memberId)?.name || "").toLowerCase().includes(staffFilter.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || "").localeCompare(a.createdAt || ""));

  return (
    <div>
      <div className="panel-title mb-1">All Staff Leave History</div>
      <div className="text-xs text-slate-600 mb-3">Every request across the team, sorted by leave date (most recent first).</div>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <select aria-label="Year" value={year} onChange={e => setYear(Number(e.target.value))} className="text-xs border border-slate-200 rounded-sm px-2.5 py-1.5 min-h-[36px] bg-white focus:outline-none focus:ring-2 focus:ring-hunter-200">{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
        <input type="text" value={staffFilter} onChange={e => setStaffFilter(e.target.value)} placeholder="Filter by staff name…" className="text-xs border border-slate-200 rounded-sm px-2.5 py-1.5 min-h-[36px] focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-300 transition" />
        <button onClick={() => setTypeFilter("ALL")} className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${typeFilter === "ALL" ? "bg-hunter-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>All ({yearRequests.length})</button>
        {Object.keys(LEAVE_TYPES).filter(k => typeCounts[k]).map(k => (
          <button key={k} onClick={() => setTypeFilter(typeFilter === k ? "ALL" : k)} className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${typeFilter === k ? "ring-2 ring-hunter-400" : ""}`} style={typeStyle(k)}>{k} ({typeCounts[k]})</button>
        ))}
      </div>
      <div className="space-y-1 max-h-[560px] overflow-y-auto custom-scrollbar">
        {rows.length === 0 && <div className="text-sm text-slate-600 text-center py-6">No records match.</div>}
        {rows.map(r => {
          const m = members.find(mm => mm.id === r.memberId);
          return (
            <div key={r.id} className="flex items-center gap-2 text-sm border border-slate-100 rounded-sm px-3 py-2 hover:border-slate-200 transition flex-wrap">
              <span className="text-sm font-medium text-slate-700 whitespace-nowrap w-24 shrink-0 truncate">{m ? m.name : "Unknown"}</span>
              <span className="text-slate-600 whitespace-nowrap w-16 shrink-0">{fmtDate(r.date)}</span>
              <TypeChip type={r.type} />
              {r.status === "pending" && <Clock size={12} className="text-hunter-400 shrink-0" title="Pending" />}
              {r.status === "rejected" && <span className="text-[11px] font-semibold text-red-700 shrink-0">Rejected{r.rejectedAt ? ` · ${fmtTs(r.rejectedAt)}` : ""}</span>}
              {r.approvedAt && <span className="text-[11px] font-semibold text-hunter-600 shrink-0 flex items-center gap-0.5"><CheckCircle2 size={10} />Approved {fmtTs(r.approvedAt)}</span>}
              {r.reason && <span className="text-xs text-slate-600 truncate flex-1 min-w-[60px]">{r.reason}</span>}
              <span className="text-[11px] text-slate-600 whitespace-nowrap shrink-0">{r.createdAt ? `Requested ${fmtTs(r.createdAt)}` : ""}</span>
              <span className="ml-auto" />{r.status !== "rejected" && <button onClick={() => setEditingRequest(r)} className="btn btn-secondary btn-sm"><Pencil size={12} />Edit</button>}
              <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="btn btn-danger btn-sm" onConfirm={() => { updateRequests(rs => rs.filter(x => x.id !== r.id)); showToast("Leave request deleted", () => updateRequests(rs => rs.some(x => x.id === r.id) ? rs : [...rs, r])); }} />
            </div>
          );
        })}
      </div>
      {editingRequest && <EditRequestModal request={editingRequest} requests={requests} isLocked={() => false} member={members.find(m => m.id === editingRequest.memberId)} labels={labels} onClose={() => setEditingRequest(null)} onSave={handleSaveEdit} validate={async u => { const latest = await refresh(); return latest ? checkEdits(latest, u) : { error: OFFLINE_ERROR }; }} canOverride />}
    </div>
  );
}
