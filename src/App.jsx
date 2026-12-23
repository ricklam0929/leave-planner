import { useState, useEffect, useRef, useMemo, memo, useCallback } from "react";
import * as XLSX from "xlsx";
import {
  Calendar as CalendarDays, CaretLeft as ChevronLeft, CaretRight as ChevronRight, CaretDown as ChevronDown,
  Plus, X, Users, FileXls as FileSpreadsheet, Tag, Lock, Gear as SettingsIcon, ClipboardText as ClipboardList,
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
const LEAVE_TYPES = {
  A:   { label: "A",   full: "Shift A",           bg: "#2E4A45", ink: "#fff" },
  C:   { label: "C",   full: "Shift C",           bg: "#6B4E36", ink: "#fff" },
  OFF: { label: "OFF", full: "Day Off",            bg: "#98B5A1", ink: "#1F2E22" },
  AL:  { label: "AL",  full: "Annual Leave",       bg: "#31628C", ink: "#fff" },
  PH:  { label: "PH",  full: "Public Holiday",     bg: "#4C4F82", ink: "#fff" },
  BL:  { label: "BL",  full: "Birthday Leave",     bg: "#B08A3D", ink: "#241A06" },
  CCL: { label: "CCL", full: "Child Care Leave",   bg: "#8C5F76", ink: "#fff" },
  RO:  { label: "RO",  full: "Time in-lieu Off",   bg: "#A34E3C", ink: "#fff" },
  GPL: { label: "GPL", full: "Govt-Paid Parental Leave", bg: "#3A7A86", ink: "#fff" },
};
const LEAVE_KEYS = Object.keys(LEAVE_TYPES);

// GPL is a one-off entitlement given to specific members (set in Manager >
// Team Members): a fixed number of days that may only be taken inside a date
// window (e.g. 28 days, 1 Jan - 31 May 2027). Unlike CCL it does NOT reset
// each calendar year, and pending requests count against it too so the cap
// can never be over-booked.
function hasGpl(m) { return (Number(m?.gplBalance) || 0) > 0; }
function leaveKeysFor(m) { return hasGpl(m) ? LEAVE_KEYS : LEAVE_KEYS.filter(k => k !== "GPL"); }
function gplTaken(requests, memberId) {
  return requests.filter(r => r.memberId === memberId && r.type === "GPL" && r.status !== "rejected").length;
}
// How many GPL days per month the member still needs to book to clear the
// balance before the window closes, counting only months still open for
// booking (not locked, not already over).
function gplPace(m, requests) {
  const total = Number(m?.gplBalance) || 0;
  const left = Math.max(total - gplTaken(requests, m.id), 0);
  if (!total || !m.gplEnd) return { total, left, openMonths: null, perMonth: null };
  const today = new Date();
  const startD = m.gplStart ? new Date(m.gplStart + "T00:00:00") : today;
  const endD = new Date(m.gplEnd + "T00:00:00");
  let y = startD.getFullYear(), mo = startD.getMonth(), openMonths = 0;
  while (y < endD.getFullYear() || (y === endD.getFullYear() && mo <= endD.getMonth())) {
    const monthEnd = new Date(y, mo + 1, 0);
    if (monthEnd >= today && !isMonthLocked(y, mo)) openMonths++;
    mo++; if (mo > 11) { mo = 0; y++; }
  }
  const perMonth = openMonths > 0 ? Math.ceil(left / openMonths) : null;
  return { total, left, openMonths, perMonth };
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
function getLabelColor(text) { return isPHLabel(text) ? PH_LABEL_COLOR : EVENT_LABEL_COLOR; }
function getLabelInk(text) { return isPHLabel(text) ? "#2B2000" : "#fff"; }
function getLabelBg(text) { return isPHLabel(text) ? "rgba(232,177,77,0.1)" : "rgba(124,58,237,0.08)"; }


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
  const dates = new Set((labels || []).filter(l => isPHLabel(l.text) && l.date?.startsWith(`${year}-`)).map(l => l.date));
  const earned = Array(12).fill(0);
  dates.forEach(d => { earned[Number(d.slice(5, 7)) - 1]++; });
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
  const dates = memberYearRequests(requests, memberId, "PH", year).map(r => r.date).concat(extraDates);
  return creditLedger(phEarnedByMonth(labels, year), dates, year, PH_MAX_HELD);
}
function memberCclLedger(requests, member, year, extraDates = []) {
  const dates = memberYearRequests(requests, member.id, "CCL", year).map(r => r.date).concat(extraDates);
  return creditLedger(cclEarnedByMonth(member.cclBalance), dates, year);
}
// 7-day rule: any 7 days in a row that the member has entered (this request
// plus what's already there) must include at least 2 OFF. Only stretches this
// request adds non-OFF days to are checked, so a stretch that's already short
// can still be fixed by adding OFF days.
function sevenDayRuleError(requests, member, entries) {
  const types = new Map(requests.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  entries.forEach(e => types.set(e.date, e.type));
  const starts = new Set();
  entries.filter(e => e.type !== "OFF").forEach(e => { for (let k = -6; k <= 0; k++) starts.add(addDaysStr(e.date, k)); });
  for (const s of [...starts].sort()) {
    const days = Array.from({ length: 7 }, (_, i) => addDaysStr(s, i));
    if (!days.every(d => types.has(d))) continue;
    const off = days.filter(d => types.get(d) === "OFF").length;
    if (off < 2) return `${fmtDate(days[0])} – ${fmtDate(days[6])}: 7 days in a row entered but only ${off} OFF. Every 7 days needs at least 2 days set to OFF.`;
  }
  return null;
}
// Two keyholders can't be off on the same day (pending or approved; A/C
// working shifts don't count as off).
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
function offCapError(requests, member, entries) {
  const offDates = entries.filter(e => e.type === "OFF").map(e => e.date);
  if (!offDates.length) return null;
  const types = new Map(requests.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  entries.forEach(e => types.set(e.date, e.type));
  const stretchAround = (date, has) => {
    let from = date, to = date;
    while (has(addDaysStr(from, -1))) from = addDaysStr(from, -1);
    while (has(addDaysStr(to, 1))) to = addDaysStr(to, 1);
    return dateRangeArr(from, to);
  };
  const stretches = [entries.map(e => e.date).sort()];
  offDates.forEach(d => stretches.push(stretchAround(d, x => types.has(x) && !SHIFT_CODES.includes(types.get(x))), stretchAround(d, x => types.has(x))));
  for (const days of stretches) {
    const off = days.filter(d => types.get(d) === "OFF").length;
    const max = maxOffFor(days.length);
    if (off > max) return `${fmtDate(days[0])} – ${fmtDate(days[days.length - 1])}: ${off} OFF in ${days.length} days in a row, but the most is ${max} (${OFF_PER_WEEK} for every 7 days). Please change ${off - max} OFF to another leave type.`;
  }
  return null;
}
// Public holidays can only be booked as PH or a working shift.
function phDayTypeOk(labels, dateStr, type) {
  return type === "PH" || SHIFT_CODES.includes(type) || !(labels || []).some(l => l.date === dateStr && isPHLabel(l.text));
}
function phDayError(labels, entries) {
  const bad = entries.find(e => !phDayTypeOk(labels, e.date, e.type));
  return bad ? `${fmtDate(bad.date)} is a public holiday, so it can only be PH or a working shift (A/C).` : null;
}
function listDates(dates) { return `${dates.slice(0, 3).map(fmtDate).join(", ")}${dates.length > 3 ? ` and ${dates.length - 3} more` : ""}`; }
// Daily limit: once that many people have leave on a date (pending or
// approved; working shifts don't count) it takes no more.
function dayFullError(requests, settings, entries) {
  const max = settings.maxSlotsPerDay;
  const full = entries.filter(e => !SHIFT_CODES.includes(e.type) && requests.filter(r => r.date === e.date && countsAsLeave(r)).length >= max).map(e => e.date);
  return full.length ? `Already ${max} people on leave on: ${listDates(full)}. That day is full — no more requests.` : null;
}
// Two leave days (shifts excluded) exactly 2 days apart with nothing recorded
// for the day in between: that lone unaccounted day is what's being flagged.
function dayGapError(requests, member, entries) {
  const types = new Map(requests.filter(r => r.memberId === member.id && r.status !== "rejected").map(r => [r.date, r.type]));
  entries.forEach(e => types.set(e.date, e.type));
  const isLeave = d => types.has(d) && !SHIFT_CODES.includes(types.get(d));
  const gaps = entries.filter(e => !SHIFT_CODES.includes(e.type) && [-1, 1].some(k => isLeave(addDaysStr(e.date, 2 * k)) && !types.has(addDaysStr(e.date, k)))).map(e => e.date);
  return gaps.length ? `Leaves a one-day gap for this member on: ${listDates(gaps)}. Request the gap day too, or mark it as a working shift (A/C).` : null;
}
// Checks for changing an existing request's type: the same rules as a new
// request. Day-full and gap only apply when a working shift becomes leave.
function editRequestError({ requests, labels, members, settings }, updated) {
  const member = members.find(m => m.id === updated.memberId);
  const original = requests.find(r => r.id === updated.id);
  if (!member || !original) return "This request no longer exists. Please close and check the calendar.";
  if (original.status === "rejected") return "This request was rejected. Please make a new request instead.";
  const others = requests.filter(r => r.id !== updated.id);
  const entries = [{ date: updated.date, type: updated.type }];
  const becomesLeave = SHIFT_CODES.includes(original.type) && !SHIFT_CODES.includes(updated.type);
  return phDayError(labels, entries)
    || (becomesLeave ? dayFullError(others, settings, entries) || dayGapError(others, member, entries) : null)
    || leaveBalanceError(others, labels, member, entries) || offCapError(others, member, entries)
    || sevenDayRuleError(others, member, entries) || keyholderClashError(others, members, member, entries);
}
// Status after an edit: staff switching a day to RO need the manager's OK;
// switching a pending RO to another type drops that hold.
function settleEdit(original, updated, managerAuthed) {
  if (!managerAuthed && updated.type === "RO" && original.type !== "RO") return { ...updated, status: "pending", pendingReason: "ro" };
  if (updated.type !== "RO" && updated.status === "pending" && updated.pendingReason === "ro") return { ...updated, status: "approved", pendingReason: undefined };
  return updated;
}
// One-time code the manager hands to a staff member, who then picks their own.
function starterCode() { return String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)); }
// Error message if `entries` ({date, type}) would use more AL, PH or CCL than
// `member` has, else null. Balances are per year of the entry; pending
// requests count as used. `requests` must not already contain the entries.
function leaveBalanceError(requests, labels, member, entries) {
  const days = n => `${n} day${n !== 1 ? "s" : ""}`;
  // GPL: only members with an entitlement, only inside their window, never
  // over the (not yearly) cap.
  const gplEntries = entries.filter(e => e.type === "GPL");
  if (gplEntries.length) {
    if (!hasGpl(member)) return `${member.name || "This member"} has no GPL entitlement.`;
    const { gplStart, gplEnd } = member;
    const outside = gplEntries.filter(e => (gplStart && e.date < gplStart) || (gplEnd && e.date > gplEnd));
    if (outside.length) return `GPL can only be taken${gplStart ? ` from ${fmtDate(gplStart)}` : ""}${gplEnd ? ` until ${fmtDate(gplEnd)}` : ""}. Not allowed on: ${outside.slice(0, 3).map(e => fmtDate(e.date)).join(", ")}${outside.length > 3 ? ` and ${outside.length - 3} more` : ""}.`;
    const gplLeft = (Number(member.gplBalance) || 0) - gplTaken(requests, member.id);
    if (gplEntries.length > gplLeft) return `Not enough GPL: ${days(Math.max(gplLeft, 0))} left, ${gplEntries.length} requested.`;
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

// Shared sub-head style for calendar-view cards ("Your requests", "Leave
// types", "Leave Balance Summary") so every section reads as the same
// labeled-card family instead of each rolling its own header treatment.
function SectionLabel({ icon: Icon, children }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 tracking-wide uppercase">
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

function ConfirmButton({ onConfirm, label, className = "", confirmLabel = "Yes, confirm", disabled = false, danger = true }) {
  const [c, setC] = useState(false);
  if (c) return (
    <span className="inline-flex items-center gap-1" style={{ animation: "viewIn 100ms cubic-bezier(0.16, 1, 0.3, 1) both" }}>
      <button onClick={() => { onConfirm(); setC(false); }} className={`text-xs px-2 py-1 rounded-sm text-white transition ${danger ? "bg-red-500 hover:bg-red-600" : "bg-hunter-700 hover:bg-hunter-800"}`}>{confirmLabel}</button>
      <button onClick={() => setC(false)} className="text-xs px-2 py-1 rounded-sm border border-slate-200 text-slate-500">Cancel</button>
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
        <button key={qp} onClick={() => setReason(qp)} className="text-[11px] px-2 py-1 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50">{qp}</button>
      ))}
      <button onClick={() => { onReject(reason.trim()); setOpen(false); setReason(""); }} className="text-xs px-3 py-1.5 rounded-sm bg-red-500 hover:bg-red-600 text-white transition">Reject</button>
      <button onClick={() => { setOpen(false); setReason(""); }} className="text-xs px-2 py-1.5 rounded-sm border border-slate-200 text-slate-500">Cancel</button>
    </span>
  );
  return <button onClick={() => setOpen(true)} disabled={disabled} className={`${className}${disabled ? " opacity-40 cursor-not-allowed" : ""}`}>{label}</button>;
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

  // Mobile FAB hides while actively scrolling so it can never sit over
  // content mid-scroll (a fixed-position FAB will otherwise transiently
  // cover whatever is scrolled beneath it, however much bottom margin a
  // section has) and reappears once scrolling settles.
  const [fabVisible, setFabVisible] = useState(true);
  const fabScrollTimer = useRef(null);
  useEffect(() => {
    function onScroll() {
      setFabVisible(false);
      clearTimeout(fabScrollTimer.current);
      fabScrollTimer.current = setTimeout(() => setFabVisible(true), 400);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); clearTimeout(fabScrollTimer.current); };
  }, []);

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
      loadTable("leave_requests").then(take("requests", setRequests)),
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
  const anyModalOpen = selectedDay || showRequestModal || showWhoAmI || showRules;

  const onDayClick = useCallback(d => setSelectedDay(d), []);
  const meMember = me ? members.find(m => m.id === me) : null;
  // Clear a stale device identity (member was removed)
  useEffect(() => {
    if (loaded && me && members.length > 0 && !members.find(m => m.id === me)) { setMe(null); localStorage.removeItem("lp_me"); }
  }, [loaded, members, me]);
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
      <div className="max-w-6xl mx-auto">
        <header className="bg-hunter-900 rounded-sm p-4 sm:p-5 mb-4 shadow-sm">
          <div className="flex items-center gap-3 text-white">
            <BeachCalendarLogo size={44} className="text-white shrink-0" />
            <div>
              <h1 className="text-base sm:text-lg font-semibold leading-none tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>Team Leave Planner</h1>
              <p className="text-[11px] text-hunter-300 mt-0.5 tracking-wide">Plan, request and manage team time off</p>
            </div>
          </div>
        </header>
        {loadError ? (
          <div role="alert" className="bg-white rounded-sm border border-slate-200 shadow-sm p-8 text-center">
            <CloudWarningIcon size={24} className="mx-auto mb-2 text-red-500" />
            <div className="font-semibold text-slate-800">Couldn't load the leave calendar</div>
            <p className="text-sm text-slate-500 mt-1 mb-4">Nothing is lost. Check your connection and try again.</p>
            <button onClick={() => { setLoadError(false); firstLoad(); }} className="bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-4 py-2 min-h-[44px] text-sm font-semibold">Try again</button>
          </div>
        ) : <CalendarSkeleton />}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-hunter-50 text-hunter-900 p-3 sm:p-5" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:text-hunter-900 focus:rounded-sm focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg">Skip to content</a>
      <div className="max-w-6xl mx-auto">
        <header className="bg-hunter-900 rounded-sm p-4 sm:p-5 mb-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 text-white">
              <BeachCalendarLogo size={44} className="text-white shrink-0" />
              <div>
                <h1 className="text-base sm:text-lg font-semibold leading-none tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>Team Leave Planner</h1>
                <p className="text-[11px] text-hunter-300 mt-0.5 tracking-wide">Plan, request and manage team time off</p>
              </div>
            </div>
            <nav aria-label="Main" className="flex gap-2">
              <button onClick={() => setView("calendar")} className={`flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-sm text-xs font-medium tracking-normal uppercase transition-[background-color,color,box-shadow,transform] active:scale-95 ${view === "calendar" ? "bg-white text-hunter-900 shadow-sm" : "text-hunter-300 hover:text-white hover:bg-white/10"}`} style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><CalendarDuotoneIcon size={15} /> Calendar</button>
              <button onClick={() => setView("manager")} className={`relative flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-sm text-xs font-medium tracking-normal uppercase transition-[background-color,color,box-shadow,transform] active:scale-95 ${view === "manager" ? "bg-white text-hunter-900 shadow-sm" : "text-hunter-300 hover:text-white hover:bg-white/10"}`} style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>
                <TelegramLogoIcon size={15} /> Manager
                {totalAlerts > 0 && <span key={totalAlerts} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow animate-badge">{totalAlerts}</span>}
              </button>
              <button onClick={() => setShowRules(true)} aria-haspopup="dialog" className="flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[44px] rounded-sm text-xs font-medium tracking-normal uppercase transition-[background-color,color,transform] active:scale-95 text-hunter-300 hover:text-white hover:bg-white/10" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><BookOpen size={15} /> Rules</button>
            </nav>
          </div>
        </header>

        <main id="main-content">
          {view === "calendar" && <div key="calendar" style={{ animation: "viewIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both" }}><CalendarView months={months} shiftMonths={shiftMonths} requests={requests} members={members} settings={settings} labels={labels} lockedSet={lockedSet} onDayClick={onDayClick} meMember={meMember} onRequestLeave={startRequest} onSwitchUser={() => switchUser()} planYear={planYear} /></div>}
          {view === "manager" && <div key="manager" style={{ animation: "viewIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both" }}><ManagerView members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} labels={labels} updateLabels={updateLabels} lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} settings={settings} updateSettings={updateSettings} authed={managerAuthed} setAuthed={setManagerAuthed} pwInput={pwInput} setPwInput={setPwInput} pwError={pwError} setPwError={setPwError} cclUsed={cclUsed} planYear={planYear} pendingApprovals={pendingApprovals} refresh={refresh} showToast={showToast} /></div>}
        </main>
      </div>

      {selectedDay && <DayModal dateStr={selectedDay} requests={requests} members={members} labels={labels} settings={settings} updateRequests={updateRequests} updateMembers={updateMembers} lockedSet={lockedSet} lockedRanges={lockedRanges} onClose={() => { setSelectedDay(null); setSelectedMemberId(null); }} onSelectMember={id => setSelectedMemberId(id)} selectedMemberId={selectedMemberId} alUsed={alUsed} phUsed={phUsed} cclUsed={cclUsed} allRequests={requests} currentYear={currentYear} onRequestLeave={startRequest} managerAuthed={managerAuthed} me={meMember} refresh={refresh} showToast={showToast} />}
      {showRequestModal && <RequestModal members={members} updateMembers={updateMembers} requests={requests} labels={labels} settings={settings} lockedSet={lockedSet} managerAuthed={managerAuthed} me={meMember} onSwitchUser={() => switchUser("request")} onClose={() => { setShowRequestModal(false); setRequestDefaultDate(null); }} refresh={refresh} onShowRules={() => setShowRules(true)} onSubmit={addBooking} defaultDate={requestDefaultDate} />}
      {showRules && <RuleBook settings={settings} rules={{ LOCK_DAY, PH_MAX_HELD, AL_H1_TARGET, DEFAULT_AL_ENTITLEMENT, OFF_PER_WEEK }} onClose={() => setShowRules(false)} />}
      {showWhoAmI && <WhoAmIModal members={members} updateMembers={updateMembers} onPick={pickMe} onClose={() => { setShowWhoAmI(false); whoAmIThen.current = null; }} current={me} />}

      {/* Mobile-only FAB; desktop uses the toolbar button. Fades out while
          scrolling so it never blocks content mid-scroll (see fabVisible). */}
      {view === "calendar" && !anyModalOpen && (
        <button onClick={() => startRequest()} aria-label="Request Leave" className={`sm:hidden fixed bottom-5 right-5 bg-hunter-700 hover:bg-hunter-800 active:scale-95 text-white rounded-full shadow-lg p-3.5 font-semibold text-sm transition-[opacity,transform,background-color] flex items-center ${fabVisible ? "opacity-100" : "opacity-0 pointer-events-none translate-y-2"}`}>
          <Plus size={18} />
        </button>
      )}

      {toast && <div className={`reduced-motion-fade fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-sm px-4 py-2.5 rounded-sm shadow-lg z-[70] flex items-center gap-3 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${toastExiting ? "opacity-0 translate-y-1" : "opacity-100 translate-y-0 motion-safe:animate-[fadeIn_200ms_ease-out]"}`}>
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
const REQUESTS_PAGE_SIZE = 3;

function YourRequestsCard({ meMember, requests, onSwitchUser }) {
  const today = todayStr();
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
  const mine = requests
    .filter(r => r.memberId === meMember.id && (r.date >= today || (r.status === "rejected" && r.rejectedAt && new Date(r.rejectedAt) >= cutoff)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 15);

  const pages = [];
  for (let i = 0; i < mine.length; i += REQUESTS_PAGE_SIZE) pages.push(mine.slice(i, i + REQUESTS_PAGE_SIZE));

  const [page, setPage] = useState(0);
  const pageCount = pages.length;
  const touchStartX = useRef(null);

  useEffect(() => { setPage(0); }, [pageCount]);

  function goTo(i) { setPage(((i % pageCount) + pageCount) % pageCount); }
  function handleTouchStart(e) { touchStartX.current = e.touches[0].clientX; }
  function handleTouchEnd(e) {
    if (touchStartX.current === null || pageCount <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    goTo(dx < 0 ? page + 1 : page - 1);
  }

  const shown = pages[page] || [];

  return (
    <div className="mb-3 bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <SectionLabel icon={ClipboardList}>Your requests — {meMember.name}</SectionLabel>
        <div className="flex items-center gap-2">
          {pageCount > 1 && (
            <div className="flex items-center gap-0.5">
              <button onClick={() => goTo(page - 1)} aria-label="Previous requests" className="text-slate-400 hover:text-slate-600 p-0.5"><ChevronLeft size={14} /></button>
              <button onClick={() => goTo(page + 1)} aria-label="Next requests" className="text-slate-400 hover:text-slate-600 p-0.5"><ChevronRight size={14} /></button>
            </div>
          )}
          <button onClick={onSwitchUser} className="text-xs text-hunter-700 hover:underline flex items-center gap-1"><UserSwitch size={12} />Not you?</button>
        </div>
      </div>
      {mine.length === 0 ? (
        <div className="text-sm text-slate-400 px-4 py-3">No upcoming leave. Tap Request Leave to book time off.</div>
      ) : (
        <div key={page} className="divide-y divide-slate-50 touch-pan-y" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          {shown.map((r, i) => (
            <div key={r.id} className="flex items-center gap-2 px-4 py-2 text-sm motion-safe:opacity-0" style={{ animation: `printLine 260ms ease-out ${i * 60}ms forwards` }}>
              <span className="text-slate-600 w-14 shrink-0">{fmtDate(r.date)}</span>
              <span className="text-xs px-2 py-0.5 rounded-full border font-medium shrink-0" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
              {r.status === "pending" && <span className="text-xs text-hunter-600 flex items-center gap-1"><Clock size={12} />Pending approval</span>}
              {r.status === "rejected" && <span className="text-xs text-red-500 truncate">Rejected{r.rejectReason ? ` — "${r.rejectReason}"` : ""}</span>}
              {isApproved(r) && <span className="text-xs text-hunter-700 flex items-center gap-1"><CheckCircle2 size={12} />Approved</span>}
            </div>
          ))}
        </div>
      )}
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-1.5 pb-2 pt-0.5">
          {pages.map((_, i) => (
            <button key={i} onClick={() => goTo(i)} aria-label={`Show requests ${i + 1} of ${pageCount}`}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${i === page ? "bg-hunter-600" : "bg-slate-200 hover:bg-slate-300"}`} />
          ))}
        </div>
      )}
    </div>
  );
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
  const labelsByDate = useMemo(() => {
    const map = new Map();
    for (const l of labels) { const a = map.get(l.date); if (a) a.push(l); else map.set(l.date, [l]); }
    return map;
  }, [labels]);

  // Leave balance summary, for the year being planned
  const currentYear = planYear;
  const newRules = usesNewRules(currentYear);
  const planMonth = firstUnlockedMonth();
  const planMonthIdx = planMonth.year === currentYear ? planMonth.month : 0;
  const h2Members = useMemo(() => {
    return members.map(m => {
    const alPlanned = plannedAheadCount(requests, m.id, "AL", currentYear);
    const alToRequest = alLeftOf(requests, m, currentYear);
    const alActual = alToRequest + alPlanned;
    const phPlanned = plannedAheadCount(requests, m.id, "PH", currentYear);
    // From 2027, PH comes from the earned-credit ledger: what's still
    // available in the first open month after anything planned there.
    let phToRequest, phAtCap = false;
    if (newRules) {
      const row = memberPhLedger(requests, labels, m.id, currentYear)[planMonthIdx];
      phToRequest = row.shortfall > 0 ? -row.shortfall : row.left;
      phAtCap = row.left >= PH_MAX_HELD;
    } else {
      phToRequest = (Number(m.phActual ?? m.phBalance) || 0) - phPlanned;
    }
    const util = alUtilization(requests, m, currentYear);
    const warn = alToRequest > 3;
    const alOver = alToRequest < 0;
    const phOver = phToRequest < 0;
    const cclTotal = m.cclBalance || 0;
    const cclUsedN = requests.filter(r => r.memberId === m.id && r.type === "CCL" && r.date.startsWith(String(currentYear)) && isApproved(r)).length;
    const cclLeft = newRules ? Math.max(memberCclLedger(requests, m, currentYear)[planMonthIdx].left, 0) : Math.max(cclTotal - cclUsedN, 0);
    return { ...m, alActual, alPlanned, phPlanned, alToRequest, phToRequest, phAtCap, util, warn, alOver, phOver, cclTotal, cclUsedN, cclLeft };
    }).sort((a, b) => b.alToRequest - a.alToRequest);
  }, [members, requests, labels, currentYear, newRules, planMonthIdx]);

  const warnCount = h2Members.filter(m => m.warn).length;
  const overCount = h2Members.filter(m => m.alOver).length;
  const behindCount = newRules ? h2Members.filter(m => m.util.h1Behind).length : 0;

  return (
    <div>
      {/* Your requests — sits above the calendar so the claimed identity is the
          first thing seen; rotates through the list 3 lines at a time. */}
      {meMember && <div key={meMember.id} style={{ animation: "viewIn 200ms cubic-bezier(0.16, 1, 0.3, 1) both" }}><YourRequestsCard meMember={meMember} requests={requests} onSwitchUser={onSwitchUser} /></div>}

      {/* Nav + legend bar */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2 bg-white border border-slate-200 rounded-sm px-3 py-2 shadow-sm">
        <div className="flex items-center gap-2">
          <button onClick={() => { shiftMonths(-NUM_MONTHS); setMobileIdx(0); }} className="flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-sm bg-slate-50 border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-600 transition active:scale-95 uppercase"><ChevronLeft size={15} /> Prev</button>
          <button onClick={() => { const n = new Date(); setMobileIdx(0); shiftMonths((n.getFullYear() * 12 + n.getMonth()) - (months[0].year * 12 + months[0].month)); }} className="px-4 py-2 min-h-[44px] rounded-sm bg-hunter-50 border border-hunter-200 hover:bg-hunter-100 text-xs font-medium text-hunter-700 transition active:scale-95 uppercase">Today</button>
          <button onClick={() => { shiftMonths(NUM_MONTHS); setMobileIdx(0); }} className="flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-sm bg-slate-50 border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-600 transition active:scale-95 uppercase">Next <ChevronRight size={15} /></button>
          <button onClick={() => onRequestLeave()} className="hidden sm:flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-sm bg-hunter-700 hover:bg-hunter-800 text-white text-xs font-semibold tracking-normal uppercase transition active:scale-95" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><Plus size={15} /> Request Leave</button>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap pr-2">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-200 inline-block border border-slate-300"></span> locked / full</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-white" style={{ boxShadow: `inset 0 0 0 2px ${PH_LABEL_COLOR}` }}></span> public holiday</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-white" style={{ boxShadow: `inset 0 0 0 2px ${EVENT_LABEL_COLOR}` }}></span> event</span>
          <span className="flex items-center gap-1"><Clock size={12} className="text-hunter-400" /> pending approval</span>
        </div>
      </div>

      {/* Mobile: single month with swipe. Desktop: 2-column grid */}
      <div
        className="touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Mobile single-column view. FAB clearance lives on the last section
            of the page (AL Summary Dashboard's mb-20) instead of here, since
            the legend + balance summary always render below this block —
            a margin here just left a dead gap before them. */}
        <div className="block lg:hidden">
          <div className="flex items-center justify-between mb-2 px-1">
            <button aria-label="Previous month" onClick={() => { if (mobileIdx > 0) setMobileIdx(mobileIdx - 1); else { shiftMonths(-NUM_MONTHS); setMobileIdx(NUM_MONTHS - 1); } }} className="p-2 rounded-sm bg-white border border-slate-200 text-slate-500 hover:bg-slate-50"><ChevronLeft size={16} /></button>
            <span className="text-sm font-semibold text-slate-700 tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>{MONTH_NAMES[months[mobileIdx]?.month]} {months[mobileIdx]?.year}</span>
            <button aria-label="Next month" onClick={() => { if (mobileIdx < NUM_MONTHS - 1) setMobileIdx(mobileIdx + 1); else { shiftMonths(NUM_MONTHS); setMobileIdx(0); } }} className="p-2 rounded-sm bg-white border border-slate-200 text-slate-500 hover:bg-slate-50"><ChevronRight size={16} /></button>
          </div>
          {swipeHintVisible && <p className="text-center text-xs text-slate-400 mb-2 transition-opacity">Swipe left or right to change month</p>}
          <div key={`${months[mobileIdx]?.year}-${months[mobileIdx]?.month}`} className="motion-safe:animate-[fadeIn_200ms_ease-out]">
            {months[mobileIdx] && <MonthGrid year={months[mobileIdx].year} month={months[mobileIdx].month} requestsByDate={requestsByDate} members={members} settings={settings} labelsByDate={labelsByDate} lockedSet={lockedSet} onDayClick={onDayClick} />}
          </div>
        </div>

        {/* Desktop 2-column view. Breakpoint intentionally lg (1024px), not sm —
            below that, two squeezed columns give narrower day cells than the
            single-column mobile view (verified dead zone at 640-800px: 43px
            cells, 40% of name chips wrapping). Single-column holds until
            there's genuinely enough room per month. */}
        <div className="hidden lg:grid gap-4 grid-cols-2 items-start">
          {months.map(m => <MonthGrid key={`${m.year}-${m.month}`} year={m.year} month={m.month} requestsByDate={requestsByDate} members={members} settings={settings} labelsByDate={labelsByDate} lockedSet={lockedSet} onDayClick={onDayClick} />)}
        </div>
      </div>

      {/* Leave type legend */}
      <div className="mt-4 flex items-center gap-1.5 sm:gap-0 flex-wrap">
        <div className="hidden sm:flex sm:flex-wrap sm:gap-2 sm:bg-white sm:rounded-sm sm:border sm:border-slate-200 sm:shadow-sm sm:p-3 sm:w-full sm:items-center">
          <div className="mb-1 w-full"><SectionLabel>Leave types</SectionLabel></div>
          {LEAVE_KEYS.map(k => (
            <div key={k} className="flex items-center gap-1.5 text-xs rounded-full border px-2.5 py-1" style={{ borderColor: LEAVE_TYPES[k].bg, backgroundColor: `${LEAVE_TYPES[k].bg}40` }}>
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: LEAVE_TYPES[k].bg }}></span>
              <span className="font-medium" style={{ color: "#091A0F" }}>{k} <span className="text-slate-600 font-normal">{LEAVE_TYPES[k].full}</span></span>
            </div>
          ))}
          <span className="text-xs text-slate-400 ml-auto">0/{settings.maxSlotsPerDay} on calendar = staff on leave / daily limit. Full days are greyed out and closed to new requests.</span>
        </div>
        <div className="sm:hidden flex items-center gap-1 px-1 flex-wrap">
          {LEAVE_KEYS.map(k => (
            <span key={k} className="text-[10px] px-1.5 py-0.5 rounded-full border font-medium" style={{ borderColor: LEAVE_TYPES[k].bg, backgroundColor: `${LEAVE_TYPES[k].bg}40`, color: "#091A0F" }}>{k} {LEAVE_TYPES[k].full}</span>
          ))}
        </div>
      </div>

      {/* AL Summary Dashboard */}
      <div className="mt-4 mb-20 bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-hunter-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CloudWarningIcon size={13} className={warnCount > 0 ? "text-hunter-300" : "text-hunter-400"} />
            <span className="flex items-center gap-1.5 text-xs font-semibold text-white tracking-wide uppercase">Leave Balance Summary</span>
            <span className="text-xs text-hunter-300 normal-case">{currentYear}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {overCount > 0 && (
              <span className="text-xs font-medium bg-red-500/20 text-white border border-red-400 rounded-full px-2 py-0.5">
                {overCount} staff over-plotted
              </span>
            )}
            {behindCount > 0 && (
              <span className="text-xs font-medium bg-gold/20 text-white border border-gold rounded-full px-2 py-0.5" title={`Everyone should have used at least ${Math.round(AL_H1_TARGET * 100)}% of their AL entitlement by 30 June`}>
                {behindCount} staff below {Math.round(AL_H1_TARGET * 100)}% by June
              </span>
            )}
            {warnCount > 0 && (
              <span className="text-xs font-medium bg-white/10 text-white border border-hunter-500 rounded-full px-2 py-0.5">
                {warnCount} staff with &gt;3 days unplanned
              </span>
            )}
          </div>
        </div>
        <div className="divide-y divide-slate-50">
          {h2Members.length === 0 && <div className="text-sm text-slate-400 text-center py-8"><Users size={20} className="mx-auto mb-2 text-slate-300" />No team members yet. Add them in the Manager page.</div>}
          {h2Members.map(m => (
            <div key={m.id} className={`flex items-center gap-3 px-4 py-2.5 ${m.warn ? "bg-hunter-50/50" : ""}`}>
              {/* Warning indicator */}
              <div className="w-1.5 h-1.5 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: m.alOver ? "#DC2626" : m.warn ? "#306F44" : m.alToRequest === 0 ? "#94A3B8" : "#CBD5E1" }}></div>
              {/* Name */}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-700 truncate">{m.name}</div>
                <div className="text-xs text-slate-600">
                  <span style={{ fontStyle: "italic" }}>{m.alActual}</span> AL to clear · <span style={{ fontStyle: "italic" }}>{m.alPlanned}</span> planned ahead · {m.alOver
                    ? <span className="text-red-500 font-semibold">{-m.alToRequest} over-plotted</span>
                    : <><span style={{ fontStyle: "italic" }}>{m.alToRequest}</span> still to request</>}
                </div>
                {newRules && (
                  <div className="text-xs text-slate-600">
                    Applied <span style={{ fontStyle: "italic" }}>{m.util.applied}</span> of <span style={{ fontStyle: "italic" }}>{m.util.entitlement}</span> AL (<span style={{ fontStyle: "italic" }}>{m.util.pct}%</span>) · {m.util.h1Behind
                      ? <span className="text-amber-700 font-semibold">Jan–Jun: {m.util.h1} of {m.util.h1Target} needed by 30 Jun</span>
                      : <span className="text-hunter-700">Jan–Jun target met ({m.util.h1}/{m.util.h1Target})</span>}
                    {m.phAtCap && <span className="text-amber-700 font-semibold"> · holding {PH_MAX_HELD} PH, use some</span>}
                  </div>
                )}
              </div>
              {/* Balance pills */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className={`text-xs font-semibold px-2 py-1 rounded-sm ${
                  m.alOver ? "bg-red-50 text-red-600 border border-red-200" :
                  m.warn ? "bg-hunter-100 text-hunter-700 border border-hunter-200" :
                  m.alToRequest === 0 ? "bg-slate-100 text-slate-500 border border-slate-200" :
                  "bg-slate-100 text-slate-600 border border-slate-200"
                }`} style={{ fontStyle: "italic" }}>{m.alToRequest} AL</div>
                <div title={newRules ? `PH still available to use in ${MONTH_NAMES[planMonthIdx]} (max ${PH_MAX_HELD} held)` : undefined} className={`text-xs font-semibold px-2 py-1 rounded-sm ${m.phOver ? "bg-red-50 text-red-600 border border-red-200" : m.phAtCap ? "bg-amber-50 text-amber-800 border border-amber-300" : m.phToRequest === 0 ? "bg-slate-100 text-slate-500 border border-slate-200" : "border border-slate-200"}`} style={!m.phOver && !m.phAtCap && m.phToRequest > 0 ? { backgroundColor: `${LEAVE_TYPES.PH.bg}40`, color: "#2F3620", fontStyle: "italic" } : { fontStyle: "italic" }}>{m.phToRequest} PH</div>
                {m.cclTotal > 0 && <div title={newRules ? `CCL available in ${MONTH_NAMES[planMonthIdx]} (earned through the year from ${m.cclTotal} days)` : undefined} className={`text-xs font-semibold px-2 py-1 rounded-sm ${m.cclLeft === 0 ? "bg-slate-100 text-slate-500 border border-slate-200" : "border border-slate-200"}`} style={m.cclLeft > 0 ? { backgroundColor: `${LEAVE_TYPES.CCL.bg}40`, color: "#4A2E3B", fontStyle: "italic" } : { fontStyle: "italic" }}>{m.cclLeft} CCL</div>}
                {hasGpl(m) && (() => {
                  const g = gplPace(m, requests);
                  const expired = g.left > 0 && g.openMonths === 0;
                  const behind = g.perMonth !== null && g.perMonth > 6;
                  return <div title={g.openMonths ? `${g.left} GPL left · about ${g.perMonth}/month needed over ${g.openMonths} open month${g.openMonths !== 1 ? "s" : ""}` : `${g.left} GPL left`} className={`text-xs font-semibold px-2 py-1 rounded-sm border ${expired || behind ? "bg-red-50 text-red-600 border-red-200" : g.left === 0 ? "bg-slate-100 text-slate-500 border-slate-200" : "border-slate-200"}`} style={!expired && !behind && g.left > 0 ? { backgroundColor: `${LEAVE_TYPES.GPL.bg}40`, color: "#173A40", fontStyle: "italic" } : { fontStyle: "italic" }}>{g.left} GPL{g.left > 0 && g.perMonth ? ` · ${g.perMonth}/mo` : ""}{expired ? " · window closed" : ""}</div>;
                })()}
              </div>
              {newRules ? (
                // Utilization bar — AL applied out of the yearly entitlement, with a tick at the June target
                <div className="w-20 shrink-0 hidden sm:block" title={`${m.util.applied} of ${m.util.entitlement} AL applied; ${Math.round(AL_H1_TARGET * 100)}% needed by 30 June`}>
                  <div className="relative h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.util.h1Behind ? "bg-gold" : "bg-hunter-500"}`}
                      style={{ width: `${Math.min(m.util.pct, 100)}%`, transformOrigin: "left center", animation: "growX 500ms cubic-bezier(0.16, 1, 0.3, 1) both" }}
                    />
                    <div className="absolute top-0 bottom-0 w-px bg-slate-500" style={{ left: `${AL_H1_TARGET * 100}%` }} />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 text-right" style={{ fontStyle: "italic" }}>{m.util.pct}% used</div>
                </div>
              ) : (
                // Progress bar — how much of the Actual balance is already planned ahead
                <div className="w-20 shrink-0 hidden sm:block">
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.alOver ? "bg-red-500" : m.alToRequest === 0 ? "bg-hunter-500" : m.warn ? "bg-hunter-300" : "bg-hunter-400"}`}
                      style={{ width: `${Math.min((m.alPlanned / Math.max(m.alActual, 1)) * 100, 100)}%`, transformOrigin: "left center", animation: "growX 500ms cubic-bezier(0.16, 1, 0.3, 1) both" }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 text-right flex items-center justify-end gap-0.5">{m.alToRequest === 0 ? <><CheckCircle2 size={10} />done</> : m.alOver ? <span className="text-red-500 font-semibold">over</span> : <><span style={{ fontStyle: "italic" }}>{m.alToRequest}</span> left</>}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const MonthGrid = memo(function MonthGrid({ year, month, requestsByDate, members, settings, labelsByDate, lockedSet, onDayClick }) {
  const weeks = getMonthGrid(year, month);
  const today = todayStr();
  const monthLocked = isMonthLocked(year, month);
  return (
    <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
      <div className="hidden sm:flex px-3 py-2 bg-hunter-700 font-semibold text-sm text-white items-center gap-1.5 tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>
        {MONTH_NAMES[month]} {year} {monthLocked && <Lock size={12} className="text-hunter-300" />}
      </div>
      <div className="grid grid-cols-7 text-[10px] sm:text-xs text-slate-400 border-b border-slate-100">
        {DAY_NAMES.map(d => <div key={d} className="text-center py-1 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {weeks.flat().map((date, idx) => {
          const dateStr = toDateStr(date);
          const inMonth = date.getMonth() === month;
          const allDayReqs = requestsByDate.get(dateStr) || [];
          const approvedReqs = allDayReqs.filter(isApproved);
          const pendingCount = allDayReqs.filter(r => r.status === "pending").length;
          // Slots = pending + approved leave (working shifts A/C don't take one).
          const used = allDayReqs.filter(countsAsLeave).length;
          const max = settings.maxSlotsPerDay;
          const full = used >= max;
          const isToday = dateStr === today;
          const dayLabels = labelsByDate.get(dateStr) || [];
          const cellLocked = isDateLocked(dateStr, lockedSet);
          const hasAnyLabel = dayLabels.length > 0;

          let cellBg = "bg-white";
          let cellStyle = {};
          const primaryLabel = inMonth && hasAnyLabel ? (dayLabels.find(l => isPHLabel(l.text)) || dayLabels[0]) : null;
          if (!inMonth) { cellBg = "bg-slate-50"; }
          else if (cellLocked || full) { cellBg = "bg-slate-100"; }
          else if (primaryLabel) { cellStyle = { backgroundColor: getLabelBg(primaryLabel.text) }; }
          // Outline the whole cell for PH/event days — a shape signal, not just
          // a color tint, so it reads at a glance even among busy leave chips.
          // Combined with the "today" ring (both use inset box-shadow so they
          // can stack instead of one Tailwind ring class clobbering the other).
          const ringLayers = [];
          if (isToday) ringLayers.push("inset 0 0 0 2px rgba(88,157,111,0.6)");
          if (primaryLabel) ringLayers.push(`inset 0 0 0 2px ${getLabelColor(primaryLabel.text)}`);
          if (ringLayers.length) cellStyle.boxShadow = ringLayers.join(", ");

          // Slot counter — muted text only, no coloured pill

          return (
            <button key={idx} onClick={() => onDayClick(dateStr)}
              aria-label={`${date.getDate()} ${MONTH_NAMES[month]}, ${used} of ${max} slots used${full ? ", full" : ""}${dayLabels.length > 0 ? ", " + dayLabels.map(l => l.text).join(", ") : ""}`}
              className={`text-left border-b border-r border-slate-100 px-1 py-1.5 sm:p-1.5 min-h-[100px] sm:min-h-[110px] flex flex-col gap-0.5 hover:brightness-[0.97] active:brightness-[0.95] transition-[filter,background-color] ${cellBg}`}
              style={cellStyle}>
              <div className="flex items-center justify-between">
                <div className={`text-[11px] sm:text-xs font-medium ${isToday ? "inline-flex items-center justify-center w-5 h-5 rounded-full bg-hunter-700 text-white" : !inMonth ? "text-slate-300" : cellLocked ? "text-slate-400" : "text-slate-600"}`}>
                  {date.getDate()}
                </div>
                <div className="flex items-center gap-0.5">
                  {pendingCount > 0 && <Clock size={10} className="text-hunter-400" />}
                  {/* lock shown on month header only */}
                </div>
              </div>

              {/* Label chips — bumped from 9px to 10px min */}
              {dayLabels.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {dayLabels.map(l => (
                    <div key={l.id} className="text-[10px] px-1 rounded truncate font-medium" style={{ backgroundColor: getLabelColor(l.text), color: getLabelInk(l.text) }}>{l.text}</div>
                  ))}
                </div>
              )}

              {/* Name-only chips — leave type shown via chip colour */}
              <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                {approvedReqs.slice(0, 5).map(r => {
                  const member = members.find(m => m.id === r.memberId);
                  const name = member ? member.name : "?";
                  return (
                    <div key={r.id} title={`${name} - ${LEAVE_TYPES[r.type]?.full || r.type}`} className="text-[10px] leading-tight px-0.5 py-0.5 rounded border truncate font-medium" style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", borderWidth: 1.5, backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>
                      {name}
                    </div>
                  );
                })}
                {approvedReqs.length > 5 && <div className="text-[10px] text-slate-400">+{approvedReqs.length - 5} more</div>}
              </div>

              {/* Slot counter — plain text with separator line */}
              {inMonth && (
                <div className="mt-auto pt-1 border-t border-slate-100 flex items-center justify-between">
                  <span className={`text-[10px] ${used >= max ? "text-red-700 font-semibold" : "text-slate-600"}`} style={{ fontStyle: "italic" }}>
                    {Math.min(used, max)}/{max}{used >= max ? " full" : ""}
                  </span>
                  {used > max && (
                    <span className="text-[10px] text-orange-400">+{used - max}</span>
                  )}
                </div>
              )}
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
          <div className="font-semibold text-slate-800 flex items-center gap-2 tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><Users size={16} className="text-hunter-600" />Who are you?</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 mb-3">Pick your name — leave requests on this device will be made as you. You'll need your passcode.</p>
          {members.length > 6 && (
            <div className="relative mb-2">
              <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={e => setQ(e.target.value)} autoFocus placeholder="Search your name…" className="w-full border border-slate-200 rounded-sm pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" />
            </div>
          )}
          <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
            {shown.map(m => (
              <button key={m.id} onClick={() => setVerifying(m)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-sm border text-sm text-left transition ${m.id === current ? "border-hunter-400 bg-hunter-50 font-semibold text-hunter-800" : "border-slate-100 text-slate-700 hover:border-hunter-200 hover:bg-hunter-50/40"}`}>
                <span className="flex items-center gap-1.5">{m.name}{m.isKeyholder && <Key size={12} className="text-amber-500" />}</span>
                {m.passcode ? <Lock size={12} className="text-slate-400" /> : <span className="text-[10px] text-slate-400">no code yet</span>}
              </button>
            ))}
            {members.length === 0 && <div className="text-sm text-slate-400 text-center py-4">No team members yet.</div>}
            {members.length > 0 && shown.length === 0 && <div className="text-sm text-slate-400 text-center py-4">No name matches "{q}".</div>}
          </div>
          <button onClick={onClose} className="w-full text-xs text-slate-400 mt-3">Skip for now</button>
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
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Key size={16} className="text-hunter-600" />{member.name}'s Passcode</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          {mode === "none" && <>
            <p className="text-sm text-slate-600">{member.name} doesn't have a passcode yet. Ask your manager for a starter code, then come back here.</p>
            <button onClick={onClose} className="w-full border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-sm py-2 text-sm font-semibold">OK</button>
          </>}
          {mode === "verify" && <>
            <label className="text-xs font-medium text-slate-500">{member.mustChangeCode ? "Enter the starter code from your manager" : "Enter your passcode"}</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleVerify} className="w-full bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm py-2 text-sm font-semibold">Unlock</button>
            {!member.mustChangeCode && <button onClick={() => { setMode("change"); setError(""); setPass1(""); setPass2(""); }} className="w-full text-xs text-hunter-700">Change my passcode</button>}
            <p className="text-xs text-slate-400 text-center">Forgot it? Ask your manager to reset it in Team Members.</p>
          </>}
          {mode === "setup" && <>
            <p className="text-xs text-slate-500">Now choose your own 4–8 digit passcode, {member.name}. You'll need it to request or change your leave.</p>
            <label className="text-xs font-medium text-slate-500">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            <label className="text-xs font-medium text-slate-500">Confirm</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleSetup} className="w-full bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm py-2 text-sm font-semibold">Set & continue</button>
          </>}
          {mode === "change" && <>
            <label className="text-xs font-medium text-slate-500">Current passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-500">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-500">Confirm new</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleChange} className="w-full bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm py-2 text-sm font-semibold">Save & continue</button>
            <button onClick={() => { setMode("verify"); setError(""); }} className="w-full text-xs text-slate-400">Back</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// ===================== Edit Request Modal =====================
function EditRequestModal({ request, member, labels, onSave, onClose, validate }) {
  const [type, setType] = useState(request.type);
  const [reason, setReason] = useState(request.reason || "");
  const [error, setError] = useState("");
  useEscape(onClose);
  const [busy, setBusy] = useState(false);
  async function save() {
    const updated = { ...request, type, reason: reason.trim(), updatedAt: new Date().toISOString() };
    setBusy(true);
    const err = type !== request.type ? await validate(updated) : null;
    setBusy(false);
    if (err) { setError(err); return; }
    onSave(updated);
  }
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Pencil size={16} className="text-hunter-600" />Edit — {fmtDate(request.date)}</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div><label className="text-xs font-medium text-slate-500">Leave type</label>
            <select value={type} onChange={e => setType(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200">{leaveKeysFor(member).filter(k => k === request.type || phDayTypeOk(labels, request.date, k)).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}</select></div>
          <div><label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} className="w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-hunter-200" /></div>
          {error && <div role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm p-2">{error}</div>}
          <button onClick={save} disabled={busy} className="w-full bg-hunter-700 hover:bg-hunter-800 disabled:bg-slate-300 text-white rounded-sm py-2 text-sm font-semibold">{busy ? "Checking…" : "Save changes"}</button>
        </div>
      </div>
    </div>
  );
}

// ===================== Day Modal =====================
function DayModal({ dateStr, requests, members, labels, settings, updateRequests, updateMembers, lockedSet, lockedRanges, onClose, onSelectMember, selectedMemberId, alUsed, phUsed, cclUsed, allRequests, onRequestLeave, managerAuthed, me, refresh, showToast }) {
  const dayRequests = requests.filter(r => r.date === dateStr);
  const dayLabels = (labels || []).filter(l => l.date === dateStr);
  const slotsUsed = dayRequests.filter(countsAsLeave).length;
  const full = slotsUsed >= settings.maxSlotsPerDay;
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
    const next = settleEdit(editingRequest, updated, managerAuthed);
    updateRequests(rs => rs.map(r => r.id === next.id ? next : r)); setEditingRequest(null);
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
            <div className="font-semibold text-slate-800 flex items-center gap-1.5"><CalendarDays size={16} className="text-hunter-600" />{niceDate}{locked && <Lock size={14} className="text-slate-400" />}{managerAuthed && <span className="text-[10px] font-semibold bg-hunter-100 text-hunter-700 border border-hunter-200 rounded-full px-2 py-0.5">Manager</span>}</div>
            <div className="text-xs text-slate-400 mt-0.5">{slotsUsed}/{settings.maxSlotsPerDay} slots used{full ? " · full, no more leave requests" : ""}</div>
            {manuallyLocked && <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><ShieldAlert size={12} />Locked by manager{lockReason ? `: ${lockReason}` : ""}</div>}
          </div>
          <button aria-label="Close" onClick={onClose} className="p-2 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-400" /></button>
        </div>
        {dayLabels.length > 0 && (
          <div className="px-4 pt-3 space-y-1">
            {dayLabels.map(l => (
              <div key={l.id} className="flex items-center gap-2 text-sm rounded-sm px-2.5 py-1.5 border border-slate-100" style={{ backgroundColor: getLabelBg(l.text) }}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>
                <span className="text-slate-700 font-medium">{l.text}</span>
                <span className="text-[10px] text-slate-500 ml-auto shrink-0">{isPHLabel(l.text) ? "Public holiday" : "Event"}</span>
              </div>
            ))}
          </div>
        )}
        {!selectedMember ? (
          <div className="p-4">
            <button onClick={() => onRequestLeave(dateStr)} disabled={(locked && !managerAuthed) || full} className="w-full mb-3 flex items-center justify-center gap-1.5 bg-hunter-700 hover:bg-hunter-800 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:active:scale-100 text-white rounded-sm py-2.5 text-sm font-semibold tracking-normal uppercase transition-[background-color,transform]" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>
              {full ? <>Day full ({slotsUsed}/{settings.maxSlotsPerDay})</> : <><Plus size={16} /> Request Leave for this day</>}
            </button>
            {dayRequests.length === 0 ? <div className="text-sm text-slate-400 text-center py-8"><CalendarDays size={20} className="mx-auto mb-2 text-slate-300" />No leave planned for this day.</div> : (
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
                          <span className="text-xs px-2 py-0.5 rounded-full border font-medium" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 transition" />
                        </div>
                      </button>
                      {pending && <div className="text-xs text-hunter-600 mt-1 flex items-center gap-1"><Clock size={12} />Pending manager approval</div>}
                      {rejected && <div className="text-xs text-red-500 mt-1 flex items-center gap-1"><X size={12} />Rejected by manager{r.rejectedAt ? ` · ${fmtTs(r.rejectedAt)}` : ""}{r.rejectReason && canSeeReason(r) ? ` — "${r.rejectReason}"` : ""}</div>}
                      {r.reason && canSeeReason(r) && <div className="text-xs text-slate-400 mt-1">"{r.reason}"</div>}
                      <div className="text-[10px] text-slate-500 mt-0.5">{r.createdAt ? `Added ${fmtTs(r.createdAt)}` : ""}{r.updatedAt ? ` · Edited ${fmtTs(r.updatedAt)}` : ""}</div>
                      {(managerAuthed || isMine(r)) && <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {locked && !managerAuthed
                          ? <span className="text-xs text-slate-400 flex items-center gap-1"><Lock size={12} />Locked — contact manager</span>
                          : managerAuthed
                            ? (
                              // Manager: direct edit + delete, no passcode, bypasses lock
                              <>
                                {!rejected && <button onClick={() => setEditingRequest(r)} className="text-xs px-3 py-1.5 rounded-sm border border-hunter-200 text-hunter-700 hover:bg-hunter-50 flex items-center gap-1 min-h-[36px]"><Pencil size={12} />Edit</button>}
                                <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-red-200 text-red-500 hover:bg-red-50" onConfirm={() => removeRequest(r)} />
                              </>
                            )
                            : (
                              // Staff: passcode-gated edit + delete
                              <>
                                {!rejected && <button onClick={() => setPasscodeFor(r)} className="text-xs px-3 py-1.5 rounded-sm border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center gap-1 min-h-[36px]"><Pencil size={12} />Edit</button>}
                                <button onClick={() => setPasscodeForDelete(r)} className="text-xs px-3 py-1.5 rounded-sm border border-red-200 text-red-500 hover:bg-red-50 flex items-center gap-1 min-h-[36px]"><Trash2 size={12} />Delete</button>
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
            <button onClick={() => onSelectMember(null)} className="text-xs text-hunter-700 mb-3 flex items-center gap-1"><ChevronLeft size={14} />Back</button>
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">{selectedMember.name}{selectedMember.isKeyholder && <Key size={14} className="text-amber-500" />}</div>
            <div className="text-sm text-slate-500 mb-2 bg-slate-50 rounded-sm p-2.5 space-y-1">
              {usesNewRules(dateYear) ? (() => {
                const u = alUtilization(allRequests, selectedMember, dateYear);
                const ph = memberPhLedger(allRequests, labels, selectedMember.id, dateYear)[date.getMonth()];
                return <>
                  <div className="flex justify-between"><span>AL {dateYear}:</span><span className="font-semibold text-slate-700">{u.applied} of {u.entitlement} applied ({u.pct}%)</span></div>
                  <div className="flex justify-between"><span>Jan–Jun target:</span><span className={`font-semibold ${u.h1Behind ? "text-amber-700" : "text-hunter-700"}`}>{u.h1} of {u.h1Target}{u.h1Behind ? " — behind" : " — met"}</span></div>
                  <div className="flex justify-between"><span>PH in {MONTH_NAMES[date.getMonth()]}:</span><span className="font-semibold text-slate-700">{Math.max(ph.left, 0)} available{ph.used ? ` (${ph.used} used)` : ""}</span></div>
                </>;
              })() : <>
                <div className="flex justify-between"><span>AL balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.alBalance || 0) - alUsed(selectedMember.id, dateYear), 0)} left ({alUsed(selectedMember.id, dateYear)} used of {selectedMember.alBalance || 0})</span></div>
                <div className="flex justify-between"><span>PH balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.phBalance || 0) - phUsed(selectedMember.id, dateYear), 0)} left ({phUsed(selectedMember.id, dateYear)} used of {selectedMember.phBalance || 0})</span></div>
              </>}
              {(selectedMember.cclBalance || 0) > 0 && (usesNewRules(dateYear)
                ? <div className="flex justify-between"><span>CCL in {MONTH_NAMES[date.getMonth()]}:</span><span className="font-semibold text-slate-700">{Math.max(memberCclLedger(allRequests, selectedMember, dateYear)[date.getMonth()].left, 0)} available (of {selectedMember.cclBalance} a year)</span></div>
                : <div className="flex justify-between"><span>CCL balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.cclBalance || 0) - cclUsed(selectedMember.id, dateYear), 0)} left ({cclUsed(selectedMember.id, dateYear)} used of {selectedMember.cclBalance || 0})</span></div>)}
              {hasGpl(selectedMember) && <div className="flex justify-between"><span>GPL balance:</span><span className="font-semibold text-slate-700">{Math.max(selectedMember.gplBalance - gplTaken(allRequests, selectedMember.id), 0)} left of {selectedMember.gplBalance}{selectedMember.gplEnd ? ` (by ${fmtDate(selectedMember.gplEnd)})` : ""}</span></div>}
            </div>
            <div className="text-xs font-semibold text-slate-500 mb-1">All leave requests in {dateYear}</div>
            <div className="space-y-1 max-h-64 overflow-y-auto custom-scrollbar">
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(dateYear))).sort((a, b) => a.date.localeCompare(b.date)).map(r => (
                <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1 gap-2">
                  <span className="text-slate-600 whitespace-nowrap">{fmtDate(r.date)}</span>
                  {r.status === "pending" && <Clock size={12} className="text-hunter-400" />}
                  {r.status === "rejected" && <span className="text-[10px] font-semibold text-red-500 uppercase">Rejected</span>}
                  {r.reason && canSeeReason(r) && <span className="text-xs text-slate-400 truncate flex-1 text-right">{r.reason}</span>}
                  <span className="text-xs px-2 py-0.5 rounded-full border font-medium" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
                  {(r.createdAt || r.updatedAt) && <span className="text-[10px] text-slate-500 whitespace-nowrap flex items-center gap-0.5">{r.updatedAt ? <><Pencil size={9} />{fmtTs(r.updatedAt)}</> : fmtTs(r.createdAt)}</span>}
                </div>
              ))}
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(dateYear))).length === 0 && <div className="text-sm text-slate-400 text-center py-4">No leave requests on record.</div>}
            </div>
          </div>
        )}
      </div>
      {passcodeFor && <PasscodeModal member={members.find(m => m.id === passcodeFor.memberId)} updateMembers={updateMembers} onClose={() => setPasscodeFor(null)} onVerified={() => { setEditingRequest(passcodeFor); setPasscodeFor(null); }} />}
      {passcodeForDelete && <PasscodeModal member={members.find(m => m.id === passcodeForDelete.memberId)} updateMembers={updateMembers} onClose={() => setPasscodeForDelete(null)} onVerified={() => { removeRequest(passcodeForDelete); setPasscodeForDelete(null); }} />}
      {editingRequest && <EditRequestModal request={editingRequest} member={members.find(m => m.id === editingRequest.memberId)} labels={labels} onClose={() => setEditingRequest(null)} onSave={handleSaveEdit} validate={async u => { const latest = await refresh(); return latest ? editRequestError(latest, u) : OFFLINE_ERROR; }} />}
    </div>
  );
}

// ===================== Request Modal =====================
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
  const minDate = managerAuthed ? undefined : firstUnlockedMonthStr();

  const thisYear = new Date().getFullYear();
  const selectedMember = members.find(m => m.id === memberId);
  const alUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const alRemaining = (selectedMember?.alBalance || 0) - alUsedCount;
  const phUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "PH" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const phRemaining = (selectedMember?.phBalance || 0) - phUsedCount;
  const cclUsedCount = selectedMember ? memberYearRequests(requests, memberId, "CCL", parseDateStr(start || initialDate).getFullYear()).length : 0;
  const cclRemaining = (selectedMember?.cclBalance || 0) - cclUsedCount;
  const gplRemaining = selectedMember ? (Number(selectedMember.gplBalance) || 0) - gplTaken(requests, memberId) : 0;

  const range = parseDateStr(end) >= parseDateStr(start) ? dateRangeArr(start, end) : [];
  // On a Public Holiday (a day carrying a "PH..." label) the only allowed types
  // are PH itself or a working shift (A/C). Anything else picked for that day is
  // automatically booked as PH, and the per-day dropdown only offers those.
  function allowedOn(d, t) { return phDayTypeOk(labels, d, t); }
  function getType(d) { const t = dayTypes[d] || bulkType; return allowedOn(d, t) ? t : "PH"; }
  function setDayType(d, t) { setDayTypes(p => ({ ...p, [d]: t })); }
  function applyBulk() { const n = {}; range.forEach(d => { n[d] = bulkType; }); setDayTypes(n); }

  const alDaysInRange = range.filter(d => getType(d) === "AL").length;
  const phDaysInRange = range.filter(d => getType(d) === "PH").length;
  const cclDaysInRange = range.filter(d => getType(d) === "CCL").length;
  const gplDaysInRange = range.filter(d => getType(d) === "GPL").length;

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
    return entries.map(e => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, memberId, date: e.date, type: e.type, reason: e.reason, status: e.status, pendingReason: e.pendingReason, createdAt: new Date().toISOString() }));
  }

  // Fetch the latest calendar first, so the checks see bookings made on other
  // devices since this screen was opened.
  const [busy, setBusy] = useState(false);
  async function handleSubmit(opts = {}) {
    if (busy) return;
    setError(""); setBusy(true);
    const latest = await refresh();
    const problem = latest ? await checkAndSubmit(latest, opts) : OFFLINE_ERROR;
    setBusy(false);
    if (problem) { setError(problem); setStep(1); }
  }
  // Returns an error message, or nothing when submitted / moved to a next step.
  async function checkAndSubmit({ requests, members, labels, lockedRanges, settings }, { passcodeOk = false, confirmed = false }) {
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
    const ruleErr = phDayError(labels, entries)
      || dayFullError(requests, settings, entries)
      || dayGapError(requests, selectedMember, entries)
      || offCapError(requests, selectedMember, entries)
      || leaveBalanceError(requests, labels, selectedMember, entries)
      || sevenDayRuleError(requests, selectedMember, entries)
      || keyholderClashError(requests, members, selectedMember, entries);
    if (ruleErr) return ruleErr;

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
      return { ...e, status: roApproval ? "pending" : "approved", pendingReason: roApproval ? "ro" : undefined };
    });
    const pendingDates = finalEntries.filter(e => e.status === "pending");
    if (!confirmed && (pendingDates.length > 0 || nudgeMonths.length > 0)) { setPhNudgeMonths(nudgeMonths); setPendingEntries(finalEntries); setStep(2); return null; }
    return await onSubmit(buildFinal(finalEntries)) ? null : "Couldn't save your request, so nothing was booked. Please check your connection and try again.";
  }

  if (step === 2 && pendingEntries) {
    const roDates = pendingEntries.filter(e => e.status === "pending" && e.pendingReason === "ro").map(e => e.date);
    const aDates = pendingEntries.filter(e => e.status === "approved").map(e => e.date);
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
        <div className="bg-white rounded-sm shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm">
            <div className="font-semibold text-slate-800 flex items-center gap-2">{roDates.length > 0 ? <><Clock size={16} className="text-hunter-500" />Manager Approval Needed</> : <><AlertTriangle size={16} className="text-amber-500" />Before you submit</>}</div>
            <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-400" /></button>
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
              <button onClick={() => setStep(1)} className="flex-1 border border-slate-200 rounded-sm py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Back</button>
              <button onClick={() => handleSubmit({ passcodeOk: true, confirmed: true })} disabled={busy} className="flex-1 bg-hunter-700 hover:bg-hunter-800 disabled:bg-slate-300 text-white rounded-sm py-2 text-sm font-semibold">{busy ? "Submitting…" : "Confirm & Submit"}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cls = "w-full mt-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-400 bg-white appearance-none";
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
      <div className="bg-white rounded-sm shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-sm z-10">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Plus size={16} className="text-hunter-600" />New Leave Request</div>
          <button aria-label="Close" onClick={onClose} className="p-1 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          {members.length === 0 && <div className="text-sm text-hunter-600 bg-hunter-50 border border-hunter-200 rounded-sm p-2">No team members yet. Add them in the Manager page first.</div>}
          {staffLocked ? (
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-sm px-3 py-2">
              <span className="text-sm text-slate-700">Requesting as <span className="font-semibold">{me.name}</span></span>
              <button onClick={onSwitchUser} className="text-xs text-hunter-700 hover:underline flex items-center gap-1"><UserSwitch size={12} />Not you?</button>
            </div>
          ) : (
            <div>
              <label className="text-xs font-medium text-slate-500">Team member</label>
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
              <div className="text-xs font-semibold text-slate-500 mb-1">Leave Balance{nr ? ` · ${startYear}` : ""}</div>
              {nr ? <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.AL.bg }}></span>Annual Leave (AL)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${nr.rangeAl > nr.alLeft ? "text-red-600" : "text-hunter-700"}`}>
                    {nr.alLeft} left{nr.rangeAl > 0 ? ` · using ${nr.rangeAl}` : ""}{nr.rangeAl > nr.alLeft && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 pl-3.5">
                  Applied {nr.util.applied} of {nr.util.entitlement} ({nr.util.pct}%) · {nr.util.h1Behind
                    ? <span className="text-amber-700 font-medium">needs {nr.util.h1Target} by 30 Jun ({nr.util.h1} so far)</span>
                    : <span className="text-hunter-700">Jan–Jun target met ({nr.util.h1}/{nr.util.h1Target})</span>}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.PH.bg }}></span>Public Holiday (PH)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${nr.phShort ? "text-red-600" : nr.ph.left >= PH_MAX_HELD ? "text-amber-700" : "text-hunter-700"}`}>
                    {Math.max(nr.ph.left, 0)} available in {MONTH_NAMES[startMonthIdx].slice(0, 3)}{nr.rangePh > 0 ? ` · using ${nr.rangePh}` : ""}{nr.phShort && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
                {nr.ph.left >= PH_MAX_HELD && <div className="text-[11px] text-amber-800 pl-3.5">You're at the {PH_MAX_HELD}-PH maximum. New public holidays are lost until you use some.</div>}
                {(selectedMember.cclBalance || 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.bg }}></span>Child Care Leave (CCL)</span>
                    <span className={`text-xs font-semibold flex items-center gap-1 ${nr.cclShort ? "text-red-600" : "text-hunter-700"}`}>
                      {Math.max(nr.ccl.left, 0)} available in {MONTH_NAMES[startMonthIdx].slice(0, 3)}{nr.rangeCcl > 0 ? ` · using ${nr.rangeCcl}` : ""}{nr.cclShort && <><AlertTriangle size={11} />insufficient</>}
                    </span>
                  </div>
                )}
              </> : <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.AL.bg }}></span>Annual Leave (AL)</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${alDaysInRange > alRemaining ? "text-red-600" : alRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                  {alRemaining} left{alDaysInRange > 0 ? ` · using ${alDaysInRange}` : ""}{alDaysInRange > alRemaining && <><AlertTriangle size={11} />insufficient</>}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.PH.bg }}></span>Public Holiday (PH)</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${phDaysInRange > phRemaining ? "text-red-600" : phRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                  {phRemaining} left{phDaysInRange > 0 ? ` · using ${phDaysInRange}` : ""}{phDaysInRange > phRemaining && <><AlertTriangle size={11} />insufficient</>}
                </span>
              </div>
              </>}
              {!nr && (selectedMember?.cclBalance || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.bg }}></span>Child Care Leave (CCL)</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${cclDaysInRange > cclRemaining ? "text-red-600" : cclRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                    {cclRemaining} left{cclDaysInRange > 0 ? ` · using ${cclDaysInRange}` : ""}{cclDaysInRange > cclRemaining && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
              )}
              {hasGpl(selectedMember) && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.GPL.bg }}></span>Parental Leave (GPL){selectedMember.gplStart && selectedMember.gplEnd ? ` · ${fmtDate(selectedMember.gplStart)}–${fmtDate(selectedMember.gplEnd)}` : ""}</span>
                  <span className={`text-xs font-semibold flex items-center gap-1 ${gplDaysInRange > gplRemaining ? "text-red-600" : gplRemaining === 0 ? "text-hunter-600" : "text-hunter-700"}`}>
                    {gplRemaining} left{gplDaysInRange > 0 ? ` · using ${gplDaysInRange}` : ""}{gplDaysInRange > gplRemaining && <><AlertTriangle size={11} />insufficient</>}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div><label className="text-xs font-medium text-slate-500">Start date</label><input type="date" value={start} onChange={e => { const v = e.target.value; setStart(v); setEnd(v); }} min={minDate} className={cls} /></div>
            <div><label className="text-xs font-medium text-slate-500">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} min={minDate && minDate > start ? minDate : start} className={cls} /></div>
          </div>
          {start > end && <div className="text-xs text-red-600">End date must be on or after start date.</div>}
          <div className="flex items-end gap-2">
            <div className="flex-1"><label className="text-xs font-medium text-slate-500">Default leave type</label>
              <select value={bulkType} onChange={e => setBulkType(e.target.value)} className={cls}>{leaveKeysFor(selectedMember).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}</select></div>
            <button onClick={applyBulk} className="border border-slate-200 rounded-sm px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Apply to all</button>
          </div>
          {range.length > 0 && (
            <div>
              <label className="text-xs font-medium text-slate-500">Per-day leave type</label>
              <div className="mt-1 border border-slate-200 rounded-sm max-h-48 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
                {range.map(d => {
                  const date = parseDateStr(d);
                  const dLocked = isDateLocked(d, lockedSet);
                  const dFull = !SHIFT_CODES.includes(getType(d)) && requests.filter(r => r.date === d && countsAsLeave(r)).length >= settings.maxSlotsPerDay;
                  const dLabels = (labels || []).filter(l => l.date === d);
                  return (
                    <div key={d} className={`flex items-center justify-between px-3 py-1.5 gap-2 ${dLocked ? "bg-slate-100" : dFull ? "bg-slate-100" : ""}`}>
                      <div className="min-w-0">
                        <span className="text-sm text-slate-600 flex items-center gap-1">{DAY_NAMES[(date.getDay() + 6) % 7]}, {fmtDate(d)}{dLocked && <Lock size={12} className="text-slate-400" />}{dFull && <span className="text-[10px] font-semibold text-red-700 uppercase">Full</span>}</span>
                        {dLabels.map(l => (
                          <span key={l.id} className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>{l.text}
                          </span>
                        ))}
                      </div>
                      <select value={getType(d)} onChange={e => setDayType(d, e.target.value)} className="border border-slate-200 rounded-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200">
                        {leaveKeysFor(selectedMember).filter(k => allowedOn(d, k)).map(k => <option key={k} value={k}>{k} — {LEAVE_TYPES[k].full}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-1">Grey = locked or full. At most {OFF_PER_WEEK} OFF for every 7 days in a row. Any full 7 days needs at least 2 OFF. Public holidays are always PH (or a working shift). <button type="button" onClick={onShowRules} className="text-hunter-700 underline underline-offset-2">See all rules</button></p>
            </div>
          )}
          <div><label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="e.g. family trip, medical appointment…" className={`${cls} resize-none`} /></div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm p-2" style={{ animation: "fadeIn 150ms ease-out both" }}>{error}</div>}
          <button onClick={() => handleSubmit()} disabled={busy || members.length === 0 || start > end} className="w-full bg-hunter-700 hover:bg-hunter-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-sm py-2 text-sm font-semibold tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>{busy ? "Checking…" : "Submit Request"}</button>
        </div>
      </div>
    </div>
  );
}

// ===================== Manager View =====================
const MANAGER_TABS = [
  { id: "reports", label: "Approvals & Reports", icon: FileSpreadsheet },
  { id: "team", label: "Team Members", icon: Users },
  { id: "labels", label: "Calendar Labels", icon: Tag },
  { id: "locked", label: "Locked Dates", icon: Lock },
  { id: "settings", label: "Settings", icon: SettingsIcon },
  { id: "log", label: "All Requests", icon: ClipboardList },
];

function ManagerView({ members, updateMembers, requests, updateRequests, labels, updateLabels, lockedRanges, updateLockedRanges, settings, updateSettings, authed, setAuthed, pwInput, setPwInput, pwError, setPwError, cclUsed, planYear, pendingApprovals, refresh, showToast }) {
  const [tab, setTab] = useState("reports");
  function logIn() { if (pwInput === managerPasswordOf(settings)) { setAuthed(true); setPwInput(""); setPwError(""); } else setPwError("Incorrect password."); }
  const totalAlerts = pendingApprovals;

  if (!authed) return (
    <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-hunter-900 p-4 flex items-center gap-3">
        <div className="bg-white/15 rounded-sm p-2"><Lock size={18} className="text-white" /></div>
        <div>
          <div className="font-semibold text-white tracking-normal uppercase" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>Manager Login</div>
          <div className="text-xs text-hunter-200/80">Access team management tools</div>
        </div>
      </div>
      <div className="p-5 min-h-[240px] flex items-center justify-center">
        <div className="w-full max-w-sm">
          <input type="password" value={pwInput} onChange={e => setPwInput(e.target.value)} placeholder="Enter manager password" className="w-full border border-slate-200 rounded-sm px-3 py-2.5 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-300 transition" onKeyDown={e => { if (e.key === "Enter") logIn(); }} />
          {pwError && <div role="alert" className="text-sm text-red-600 mb-3 bg-red-50 border border-red-200 rounded-sm px-3 py-2">{pwError}</div>}
          <button onClick={logIn} className="w-full bg-hunter-700 hover:bg-hunter-800 active:scale-[0.98] text-white rounded-sm py-2.5 text-sm font-semibold tracking-normal uppercase transition-[background-color,transform] flex items-center justify-center gap-1.5" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><SignIn size={15} />Log in</button>
          <div className="text-xs text-slate-400 mt-3 text-center">Contact your store manager if you need access.</div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        {/* Tab row with fade-right scroll hint */}
        <div className="relative min-w-0 sm:flex-1">
          <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1">
            {MANAGER_TABS.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.id} onClick={() => setTab(t.id)} className={`relative whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-sm text-sm font-medium tracking-normal uppercase transition ${tab === t.id ? "bg-hunter-700 text-white shadow-sm" : t.id === "reports" && totalAlerts > 0 ? "bg-white text-slate-600 border border-hunter-300 hover:bg-slate-50" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`} style={{ fontFamily: "'Typo Grotesk', sans-serif" }}>
                  <Icon size={14} />{t.label}
                  {t.id === "reports" && totalAlerts > 0 && <span key={totalAlerts} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow animate-badge">{totalAlerts}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <button onClick={() => { setAuthed(false); setPwInput(""); setPwError(""); }} className="flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-sm text-sm font-medium tracking-normal uppercase bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-red-500 transition self-end sm:self-auto sm:shrink-0" style={{ fontFamily: "'Typo Grotesk', sans-serif" }}><LogOut size={14} />Log Out</button>
      </div>
      {managerPasswordOf(settings) === FIRST_LOGIN_PASSWORD && (
        <div role="alert" className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-sm p-3 flex items-center justify-between gap-3 flex-wrap">
          <span className="flex items-center gap-1.5"><AlertTriangle size={14} className="shrink-0" />You're still using the original password, which is public. Please change it now.</span>
          <button onClick={() => setTab("settings")} className="text-xs font-semibold px-3 py-1.5 min-h-[36px] rounded-sm bg-red-600 hover:bg-red-700 text-white">Change password</button>
        </div>
      )}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-4 min-h-[300px]">
        <div key={tab} style={{ animation: "viewIn 150ms cubic-bezier(0.16, 1, 0.3, 1) both" }}>
          {tab === "reports" && <ReportsPanel members={members} requests={requests} updateRequests={updateRequests} settings={settings} showToast={showToast} />}
          {tab === "team" && <TeamPanel members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} cclUsed={cclUsed} currentYear={planYear} labels={labels} showToast={showToast} />}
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
function ReportsPanel({ members, requests, updateRequests, settings, showToast }) {
  const today = new Date();
  const opts = [0, 1, 2].map(offset => { let m = today.getMonth() + offset, y = today.getFullYear(); while (m > 11) { m -= 12; y += 1; } return { year: y, month: m, label: `${MONTH_NAMES[m]} ${y}` }; });
  const [ri, setRi] = useState(1);
  const rm = opts[ri];
  const due = REPORT_DAY - today.getDate();
  let ds, dc, db;
  if (due > 0) { ds = `Due in ${due} day${due !== 1 ? "s" : ""} (by the ${REPORT_DAY}th)`; dc = "text-slate-600"; db = "bg-slate-50 border-slate-100"; }
  else if (due === 0) { ds = `Due today (the ${REPORT_DAY}th)`; dc = "text-hunter-700"; db = "bg-hunter-50 border-hunter-100"; }
  else { ds = `Overdue by ${-due} day${-due !== 1 ? "s" : ""}`; dc = "text-hunter-800"; db = "bg-hunter-50 border-hunter-200"; }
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
  const ms = `${rm.year}-${pad(rm.month + 1)}`;
  const mr = requests.filter(r => r.date.startsWith(ms)).sort((a, b) => a.date.localeCompare(b.date));
  function exportXL() {
    const rows = mr.map(r => { const m = members.find(mm => mm.id === r.memberId); return { Date: r.date, Member: m ? m.name : "Unknown", Type: r.type, Reason: r.reason || "", Status: r.status === "pending" ? "Pending approval" : r.status === "rejected" ? "Rejected" : "Approved" }; });
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Date: "", Member: "", Type: "", Reason: "", Status: "" }]);
    ws["!cols"] = [{ wch: 12 }, { wch: 20 }, { wch: 8 }, { wch: 30 }, { wch: 16 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Report");
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `leave-report-${rm.year}-${pad(rm.month + 1)}.xlsx`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  }
  return (
    <div className="space-y-5">
      {pappr.length > 0 && (
        <div className="border border-hunter-200 bg-hunter-50 rounded-sm p-3">
          <div className="font-semibold text-hunter-700 mb-2 flex items-center gap-1.5"><Clock size={16} />Pending Leave Approvals ({pappr.length})</div>
          <p className="text-xs text-hunter-600 mb-2">These requests need manager approval — see the reason next to each. Approve to add to calendar or reject to remove.</p>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button onClick={() => approve([...selAppr])} disabled={selAppr.size === 0} className={`text-xs bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-1.5 flex items-center gap-1 min-h-[36px] ${selAppr.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}><CheckCircle2 size={12} />Approve Selected ({selAppr.size})</button>
            <RejectButton label={`Reject Selected (${selAppr.size})`} disabled={selAppr.size === 0} className="text-xs border border-slate-200 rounded-sm px-3 py-1.5 min-h-[36px] text-slate-600 hover:bg-slate-50" onReject={reason => reject([...selAppr], reason)} />
            <ConfirmButton label="Approve All" confirmLabel={`Yes, approve all ${pappr.length}`} danger={false} className="text-xs bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-1.5 min-h-[36px] flex items-center gap-1" onConfirm={() => approve(pappr.map(r => r.id))} />
          </div>
          <div className="space-y-2">
            {pappr.map(r => {
              const m = members.find(mm => mm.id === r.memberId);
              const approvedThatDay = requests.filter(x => x.date === r.date && isApproved(x) && countsAsLeave(x));
              const removing = removingIds.has(r.id);
              return (
                <div key={r.id} className="reduced-motion-fade grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]" style={{ gridTemplateRows: removing ? "0fr" : "1fr", opacity: removing ? 0 : 1 }}>
                  <div className="overflow-hidden">
                    <div className="flex items-center gap-2 flex-wrap border border-hunter-100 bg-white rounded-sm p-2 text-sm">
                      <input type="checkbox" checked={selAppr.has(r.id)} onChange={() => toggle(setSelAppr, r.id)} className="accent-hunter-700" />
                      <div className="flex-1 min-w-[180px]">
                        <div className="font-medium text-slate-700 flex items-center gap-1.5 flex-wrap">{m ? m.name : "Unknown"} — {fmtDate(r.date)} <span className="text-xs px-2 py-0.5 rounded-full border font-medium" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
                          {r.pendingReason === "keyholder" && <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 flex items-center gap-1"><Key size={10} />Keyholder conflict</span>}
                          {r.pendingReason === "ro" && <span className="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-full px-2 py-0.5">RO needs approval</span>}
                        </div>
                        {r.reason && <div className="text-xs text-slate-400">"{r.reason}"</div>}
                        <div className="text-xs text-slate-400">
                          {approvedThatDay.length === 0 ? "No one approved on this day yet" : `Already off (${approvedThatDay.length}/${settings.maxSlotsPerDay}): ${approvedThatDay.map(x => `${members.find(mm => mm.id === x.memberId)?.name || "?"} (${x.type})`).join(", ")}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        <button onClick={() => approve([r.id])} className="text-xs bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-1.5 min-h-[36px] flex items-center gap-1"><CheckCircle2 size={12} />Approve</button>
                        <RejectButton label="Reject" className="text-xs border border-slate-200 rounded-sm px-3 py-1.5 min-h-[36px] text-slate-600" onReject={reason => reject([r.id], reason)} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5"><FileSpreadsheet size={16} className="text-hunter-600" />Monthly Report</div>
          <div className="relative">
            <select value={ri} onChange={e => setRi(Number(e.target.value))} className="appearance-none border border-slate-200 rounded-sm px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 bg-white text-slate-700">{opts.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
        {ri === 1 && <div className={`text-sm mb-3 rounded-sm border px-3 py-2 ${dc} ${db}`}>Report for {rm.label}: {ds}.</div>}
        <div className="flex justify-end mb-2"><button onClick={exportXL} className="text-sm bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-1.5 font-medium flex items-center gap-1.5 min-h-[36px]"><Download size={14} />Export {rm.label} to Excel</button></div>
        <div className="max-h-72 overflow-y-auto custom-scrollbar border border-slate-100 rounded-sm">
          {mr.length === 0 ? <div className="text-sm text-slate-400 text-center py-3">No requests yet for {rm.label}.</div> : (
            <div className="space-y-1 p-2">
              {mr.map(r => {
                const m = members.find(mm => mm.id === r.memberId); return (
                  <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
                    <span className="text-slate-600 whitespace-nowrap">{fmtDate(r.date)}</span>
                    <span className="text-slate-700 font-medium whitespace-nowrap">{m ? m.name : "Unknown"}</span>
                    {r.status === "pending" && <Clock size={12} className="text-hunter-400" />}
                    {r.status === "rejected" && <span className="text-[10px] font-semibold text-red-500 uppercase">Rejected</span>}
                    {r.reason && <span className="text-xs text-slate-400 truncate flex-1">{r.reason}</span>}
                    <span className="text-xs px-2 py-0.5 rounded-full border font-medium" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Team Members ----------
function TeamPanel({ members, updateMembers, requests, updateRequests, cclUsed, currentYear, labels, showToast }) {
  const [newName, setNewName] = useState("");
  const [newAl, setNewAl] = useState(14);
  function addMember() {
    if (!newName.trim()) return;
    const nowYM = new Date().getFullYear() + "-" + pad(new Date().getMonth() + 1);
    const phCount = labels.filter(l => isPHLabel(l.text) && l.date >= nowYM + "-01").length;
    const al = Number(newAl) || 0;
    const m = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: newName.trim(), alBalance: al, phBalance: phCount, cclBalance: 0, alActual: al, phActual: phCount, isKeyholder: false, passcode: starterCode(), mustChangeCode: true, order: members.length, ...(newRules ? { alEntitlements: { [currentYear]: al } } : {}) };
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
  function updateGpl(id, patch) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, ...patch } : m)); }
  function updateAlActual(id, v) { updateMembers(ms => ms.map(m => m.id !== id ? m : newRules ? setYearField(m, "alActuals", v) : { ...m, alActual: Number(v) || 0 })); }
  function updatePhActual(id, v) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, phActual: Number(v) || 0 } : m)); }
  function plannedAhead(memberId, type) { return plannedAheadCount(requests, memberId, type, currentYear); }
  function phActualOf(m) { return Number(m.phActual ?? m.phBalance) || 0; }
  const planMonth = firstUnlockedMonth();
  const planMonthIdx = planMonth.year === currentYear ? planMonth.month : 0;
  function toggleKH(id) { updateMembers(ms => ms.map(m => m.id === id ? { ...m, isKeyholder: !m.isKeyholder } : m)); }
  function giveCodes(ids) { updateMembers(ms => ms.map(m => ids.includes(m.id) ? { ...m, passcode: starterCode(), mustChangeCode: true } : m)); }
  function removeMember(id) {
    const member = members.find(m => m.id === id);
    const theirs = requests.filter(r => r.memberId === id);
    updateMembers(ms => ms.filter(m => m.id !== id));
    updateRequests(rs => rs.filter(r => r.memberId !== id));
    showToast(`${member?.name || "Member"} removed`, () => {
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
    const pos = new Map(next.map((m, idx) => [m.id, idx]));
    updateMembers(ms => ms.map(m => ({ ...m, order: pos.get(m.id) ?? m.order })).sort((a, b) => a.order - b.order));
  }
  const noCode = members.filter(m => !m.passcode);
  const inp = "border border-slate-200 rounded-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200 w-16";
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Users size={16} className="text-hunter-600" />Team Members ({currentYear})</div>
      {noCode.length > 0 && (
        <div className="mb-3 text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-sm p-3 flex items-center justify-between gap-3 flex-wrap">
          <span>{noCode.length} team member{noCode.length !== 1 ? "s have" : " has"} no passcode and can't request leave yet: {noCode.map(m => m.name).join(", ")}.</span>
          <button onClick={() => giveCodes(noCode.map(m => m.id))} className="text-xs font-semibold px-3 py-1.5 min-h-[36px] rounded-sm bg-hunter-700 hover:bg-hunter-800 text-white">Give starter codes</button>
        </div>
      )}
      <div className="space-y-2">
        {members.map((m, i) => {
          const cu = cclUsed(m.id, currentYear);
          const cr = newRules ? Math.max(memberCclLedger(requests, m, currentYear)[planMonthIdx].left, 0) : Math.max((m.cclBalance || 0) - cu, 0);
          const reqCount = requests.filter(r => r.memberId === m.id).length;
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
            <div key={m.id} className="border border-slate-100 rounded-sm p-2.5 hover:border-slate-200 transition">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <div className="flex flex-col shrink-0 -my-1">
                  <button onClick={() => moveMember(m.id, -1)} disabled={i === 0} aria-label={`Move ${m.name} up`} className="p-0.5 rounded-sm text-slate-400 hover:text-hunter-700 hover:bg-hunter-50 disabled:opacity-20 disabled:pointer-events-none transition"><ChevronUp size={14} /></button>
                  <button onClick={() => moveMember(m.id, 1)} disabled={i === members.length - 1} aria-label={`Move ${m.name} down`} className="p-0.5 rounded-sm text-slate-400 hover:text-hunter-700 hover:bg-hunter-50 disabled:opacity-20 disabled:pointer-events-none transition"><ChevronDown size={14} /></button>
                </div>
                <div className="flex-1 font-medium text-slate-700 text-sm min-w-[100px]">{m.name}</div>
                <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                  <input type="checkbox" checked={!!m.isKeyholder} onChange={() => toggleKH(m.id)} className="accent-hunter-700" /><Key size={12} className={m.isKeyholder ? "text-amber-500" : "text-slate-300"} /> Keyholder
                </label>
                <span className={`text-xs flex items-center gap-1 ${m.passcode ? "text-green-600" : "text-slate-400"}`}>{m.passcode ? <Lock size={12} /> : <Unlock size={12} />}{m.mustChangeCode ? <>starter code <strong className="tracking-widest text-slate-800">{m.passcode}</strong></> : m.passcode ? "code set" : "no code"}</span>
                {m.passcode && <ConfirmButton label="Reset code" confirmLabel="Yes, give a new starter code" className="text-xs px-2 py-1.5 min-h-[36px] rounded-sm border border-slate-200 text-slate-600 hover:bg-slate-50" onConfirm={() => giveCodes([m.id])} />}
                <ConfirmButton label="Remove" confirmLabel={reqCount > 0 ? `Yes, remove (${reqCount} record${reqCount !== 1 ? 's' : ''} deleted)` : "Yes, remove"} className="text-xs px-2 py-1.5 min-h-[36px] text-red-500 hover:text-red-700 border border-red-100 rounded-sm hover:bg-red-50" onConfirm={() => removeMember(m.id)} />
              </div>
              <div className="border border-slate-100 rounded-sm overflow-hidden overflow-x-auto custom-scrollbar">
                <div className="grid grid-cols-[44px_60px_60px_84px_1fr] gap-x-2 px-2 py-1 bg-slate-50 text-[9px] font-semibold text-slate-400 uppercase tracking-wide min-w-[380px]">
                  <span></span>{newRules ? <span title={`Yearly AL entitlement for ${currentYear} (default ${DEFAULT_AL_ENTITLEMENT})`}>Entitled</span> : <span title="Initial Allocation">Initial</span>}<span>Actual</span><span>Planned ahead</span><span>Remaining</span>
                </div>
                <div className="grid grid-cols-[44px_60px_60px_84px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 min-w-[380px]">
                  <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.AL.bg }}></span>AL</span>
                  <input type="number" min="0" aria-label={`${m.name} AL ${newRules ? `entitlement ${currentYear}` : "initial allocation"}`} value={alEntitlementOf(m, currentYear)} onChange={e => updateAlBal(m.id, e.target.value)} className={inp} title={newRules ? `Yearly AL entitlement for ${currentYear}` : "Initial Allocation — the target staff plan against"} />
                  <input type="number" min="0" aria-label={`${m.name} AL actual`} value={alActual} onChange={e => updateAlActual(m.id, e.target.value)} className={inp} title="Actual balance — your own running number, unaffected by planning" />
                  <span className={alOver ? "text-red-500 font-semibold" : "text-slate-500"} title="Approved or pending AL in months not yet locked">{alPlanned}</span>
                  <span className={alOver ? "text-red-500 font-semibold" : "text-hunter-700 font-medium"}>{alRemaining} left{alOver && <span className="ml-1 text-red-500 font-semibold">· over-plotted</span>}</span>
                </div>
                {newRules && (
                  <div className="px-2 py-1 text-[11px] text-slate-500 border-t border-slate-100 min-w-[380px]">
                    Applied {util.applied} of {util.entitlement} ({util.pct}%) · {util.h1Behind
                      ? <span className="text-amber-700 font-semibold">Jan–Jun {util.h1} of {util.h1Target} needed ({Math.round(AL_H1_TARGET * 100)}% by 30 Jun)</span>
                      : <span className="text-hunter-700">Jan–Jun target met ({util.h1}/{util.h1Target})</span>}
                  </div>
                )}
                {newRules ? (
                  <div className="grid grid-cols-[44px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 min-w-[380px]">
                    <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.PH.bg }}></span>PH</span>
                    <span className={phRow.shortfall > 0 ? "text-red-500 font-semibold" : phRow.left >= PH_MAX_HELD ? "text-amber-700 font-semibold" : "text-slate-600"}>
                      Automatic · {phRow.shortfall > 0 ? `${phRow.shortfall} over in ${MONTH_NAMES[planMonthIdx]}` : `${phRow.left} available in ${MONTH_NAMES[planMonthIdx]}`}{phRow.left >= PH_MAX_HELD ? ` (at the ${PH_MAX_HELD} max)` : ""}
                    </span>
                  </div>
                ) : (
                <div className="grid grid-cols-[44px_60px_60px_84px_1fr] gap-x-2 items-center px-2 py-1.5 text-xs border-t border-slate-100 min-w-[380px]">
                  <span className="flex items-center gap-1 font-medium text-slate-600"><span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: LEAVE_TYPES.PH.bg }}></span>PH</span>
                  <input type="number" value={m.phBalance || 0} onChange={e => updatePhBal(m.id, e.target.value)} className={inp} title="Initial Allocation — the target staff plan against" />
                  <input type="number" value={phActualOf(m)} onChange={e => updatePhActual(m.id, e.target.value)} className={inp} title="Actual balance — your own running number, unaffected by planning" />
                  <span className={phOver ? "text-red-500 font-semibold" : "text-slate-500"} title="Approved or pending PH in months not yet locked">{phPlanned}</span>
                  <span className={phOver ? "text-red-500 font-semibold" : "text-hunter-700 font-medium"}>{phRemaining} left{phOver && <span className="ml-1 text-red-500 font-semibold">· over-plotted</span>}</span>
                </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs mt-2">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.CCL.bg }}></span>
                <span className="text-slate-500 font-medium">CCL:</span>
                <input type="number" value={m.cclBalance || 0} onChange={e => updateCclBal(m.id, e.target.value)} className={inp} />
                <span className={cr === 0 ? "text-red-500 font-semibold" : "text-hunter-700 font-medium"}>{cr} {newRules ? `available in ${MONTH_NAMES[planMonthIdx]} (of ${m.cclBalance || 0} a year)` : "left"}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs mt-2 flex-wrap">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: LEAVE_TYPES.GPL.bg }}></span>
                <span className="text-slate-500 font-medium" title="Govt-Paid Parental Leave — leave at 0 for anyone not entitled">GPL:</span>
                <input type="number" min="0" value={m.gplBalance || 0} onChange={e => updateGpl(m.id, { gplBalance: Math.max(0, Number(e.target.value) || 0) })} className={inp} />
                {hasGpl(m) && <>
                  <span className="text-slate-500">from</span>
                  <input type="date" value={m.gplStart || ""} onChange={e => updateGpl(m.id, { gplStart: e.target.value || null })} className="border border-slate-200 rounded-sm px-1.5 py-1 text-xs" />
                  <span className="text-slate-500">to</span>
                  <input type="date" value={m.gplEnd || ""} onChange={e => updateGpl(m.id, { gplEnd: e.target.value || null })} className="border border-slate-200 rounded-sm px-1.5 py-1 text-xs" />
                  <span className="text-hunter-700 font-medium">{Math.max(m.gplBalance - gplTaken(requests, m.id), 0)} left</span>
                </>}
              </div>
            </div>
          );
        })}
        {members.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No team members yet.</div>}
      </div>
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
        <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && addMember()} placeholder="New team member name" maxLength={60} className="flex-1 border border-slate-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" />
        <div className="flex items-center gap-1"><span className="text-xs text-slate-500">AL</span><input type="number" value={newAl} onChange={e => setNewAl(e.target.value)} className="w-16 border border-slate-200 rounded-sm px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hunter-200" /></div>
        <button onClick={addMember} className="bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[44px]"><Plus size={14} />Add</button>
      </div>
      {newRules ? (
        <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-400">
          AL: everyone is entitled to {DEFAULT_AL_ENTITLEMENT} days in {currentYear} unless you change it above, and should have used {Math.round(AL_H1_TARGET * 100)}% by 30 June.
          PH: earned automatically, one per public holiday labelled on the calendar (Calendar Labels starting "PH"). Each can be used from the 1st of its month and carries forward until used; nobody holds more than {PH_MAX_HELD} — a holiday earned at {PH_MAX_HELD} is lost.
          CCL: the yearly number above is earned through the year (6 days = 1 every two months, from Jan) and carries forward until used; it can't be taken in advance.
        </p>
      ) : (
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-400 flex-1">PH balance is set to remaining PH days in the year (based on PH labels from this month onwards) when a member is added.</p>
        <ConfirmButton
          label="Reset all PH to 11"
          confirmLabel="Yes, reset all"
          className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-hunter-200 text-hunter-600 hover:bg-hunter-50 whitespace-nowrap"
          onConfirm={() => updateMembers(ms => ms.map(m => ({ ...m, phBalance: 11 })))}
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
      <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5"><Tag size={16} className="text-hunter-600" />Calendar Labels</div>
      <p className="text-xs text-slate-400 mb-3">Labels starting with the word <span className="font-medium">"PH"</span> (e.g. "PH - Christmas Day") are Public Holidays — they appear highlighted on the calendar, and from {RULES_FROM_YEAR} each one gives everyone a PH day. All other labels are Event labels.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-500">Date</label><input type="date" value={labelDate} onChange={e => setLabelDate(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[160px]">
          <label className="text-xs font-medium text-slate-500">Label text</label>
          <input value={labelText} onChange={e => setLabelText(e.target.value)} placeholder='e.g. "PH - Christmas Day" or "Stocktake"' className={cls} />
          {labelText.trim() && <div className="mt-1 text-xs px-2 py-1 rounded inline-flex items-center gap-1.5 font-medium" style={{ backgroundColor: getLabelColor(labelText), color: getLabelInk(labelText) }}>{isph ? "Public Holiday label" : "Event label"}</div>}
        </div>
        <button onClick={addLabel} className="bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[44px]"><Plus size={14} />Add</button>
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
        {[...labels].sort((a, b) => a.date.localeCompare(b.date)).map(l => (
          <div key={l.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
            <span className="text-slate-600 whitespace-nowrap">{fmtDate(l.date)}</span>
            <span className="flex items-center gap-1.5 flex-1 ml-1">
              <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>
              <span className="text-slate-700 truncate">{l.text}</span>
              {isPHLabel(l.text) && <span className="text-xs text-hunter-600 bg-hunter-50 border border-hunter-200 rounded-full px-1.5 py-0.5 shrink-0">PH</span>}
            </span>
            <button onClick={() => removeLabel(l.id)} className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-red-100 text-red-500 hover:bg-red-50">Remove</button>
          </div>
        ))}
        {labels.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No labels added yet.</div>}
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
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Lock size={16} className="text-hunter-600" />Locked Dates</div>
      <p className="text-xs text-slate-400 mb-3">Lock specific dates to prevent leave requests. Locked dates appear greyed out on the calendar.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-500">Start date</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className={cls} /></div>
        <div><label className="text-xs font-medium text-slate-500">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[140px]"><label className="text-xs font-medium text-slate-500">Reason (optional)</label><input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Year-end sale period" className={cls} /></div>
        <button onClick={addRange} className="bg-hunter-700 hover:bg-hunter-800 text-white rounded-sm px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[44px]"><Lock size={14} />Lock</button>
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm p-2 mb-3">{error}</div>}
      <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
        {[...lockedRanges].sort((a, b) => a.start.localeCompare(b.start)).map(r => {
          const count = dateRangeArr(r.start, r.end).length;
          return (
            <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
              <span className="text-slate-600 whitespace-nowrap flex items-center gap-1"><Lock size={12} className="text-slate-400" />{r.start === r.end ? fmtDate(r.start) : `${fmtDate(r.start)} → ${fmtDate(r.end)}`}</span>
              <span className="text-xs text-slate-400">{count} day{count !== 1 ? "s" : ""}</span>
              {r.label && <span className="text-slate-700 flex-1 truncate">{r.label}</span>}
              <button onClick={() => updateLockedRanges(rs => rs.filter(x => x.id !== r.id))} className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-red-100 text-red-500 hover:bg-red-50">Remove</button>
            </div>
          );
        })}
        {lockedRanges.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No manually locked dates.</div>}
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
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><SettingsIcon size={16} className="text-hunter-600" />Settings</div>
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-slate-600">Daily leave limit (staff on leave per day, pending or approved, A/C shifts not counted). Once reached, the day greys out and takes no more requests:</label>
        <input type="number" min="1" value={settings.maxSlotsPerDay} onChange={e => updateSettings({ maxSlotsPerDay: Math.max(1, Number(e.target.value) || 1) })} className={`${cls} w-20`} />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-sm text-slate-600">Change manager password:</label>
        <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" className={`${cls} flex-1 min-w-[140px]`} />
        <button onClick={() => { if (pw.trim()) { updateSettings({ managerPassword: pw.trim() }); setPw(""); } }} className="bg-slate-600 hover:bg-slate-700 text-white rounded-sm px-3 py-1.5 min-h-[36px] text-sm font-medium">Update</button>
      </div>
      <p className="text-xs text-slate-400 mt-4">Auto-lock: months lock from the {LOCK_DAY}th of the prior month. Report: next month due by the {REPORT_DAY}th. Use Locked Dates tab for specific date blocking.</p>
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
    const next = settleEdit(editingRequest, updated, true);
    updateRequests(rs => rs.map(r => r.id === next.id ? next : r));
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
      <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5"><ClipboardList size={16} className="text-hunter-600" />All Staff Leave History</div>
      <div className="text-xs text-slate-400 mb-3">Every request across the team, sorted by leave date (most recent first).</div>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <select aria-label="Year" value={year} onChange={e => setYear(Number(e.target.value))} className="text-xs border border-slate-200 rounded-sm px-2.5 py-1.5 min-h-[36px] bg-white focus:outline-none focus:ring-2 focus:ring-hunter-200">{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
        <input type="text" value={staffFilter} onChange={e => setStaffFilter(e.target.value)} placeholder="Filter by staff name…" className="text-xs border border-slate-200 rounded-sm px-2.5 py-1.5 min-h-[36px] focus:outline-none focus:ring-2 focus:ring-hunter-200 focus:border-hunter-300 transition" />
        <button onClick={() => setTypeFilter("ALL")} className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${typeFilter === "ALL" ? "bg-hunter-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>All ({yearRequests.length})</button>
        {LEAVE_KEYS.filter(k => typeCounts[k]).map(k => (
          <button key={k} onClick={() => setTypeFilter(typeFilter === k ? "ALL" : k)} className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${typeFilter === k ? "ring-2 ring-hunter-400" : ""}`} style={{ backgroundColor: LEAVE_TYPES[k].bg, color: LEAVE_TYPES[k].ink }}>{k} ({typeCounts[k]})</button>
        ))}
      </div>
      <div className="space-y-1 max-h-[560px] overflow-y-auto custom-scrollbar">
        {rows.length === 0 && <div className="text-sm text-slate-400 text-center py-6">No records match.</div>}
        {rows.map(r => {
          const m = members.find(mm => mm.id === r.memberId);
          return (
            <div key={r.id} className="flex items-center gap-2 text-sm border border-slate-100 rounded-sm px-3 py-2 hover:border-slate-200 transition flex-wrap">
              <span className="text-sm font-medium text-slate-700 whitespace-nowrap w-24 shrink-0 truncate">{m ? m.name : "Unknown"}</span>
              <span className="text-slate-500 whitespace-nowrap w-16 shrink-0">{fmtDate(r.date)}</span>
              <span className="text-xs px-2 py-0.5 rounded-full border font-medium shrink-0" title={LEAVE_TYPES[r.type]?.full} style={{ borderColor: LEAVE_TYPES[r.type]?.bg || "#94A3B8", backgroundColor: `${LEAVE_TYPES[r.type]?.bg || "#94A3B8"}40`, color: "#091A0F" }}>{r.type}</span>
              {r.status === "pending" && <Clock size={12} className="text-hunter-400 shrink-0" title="Pending" />}
              {r.status === "rejected" && <span className="text-[10px] font-semibold text-red-500 uppercase shrink-0">Rejected{r.rejectedAt ? ` · ${fmtTs(r.rejectedAt)}` : ""}</span>}
              {r.approvedAt && <span className="text-[10px] font-semibold text-hunter-600 uppercase shrink-0 flex items-center gap-0.5"><CheckCircle2 size={10} />Approved {fmtTs(r.approvedAt)}</span>}
              {r.reason && <span className="text-xs text-slate-400 truncate flex-1 min-w-[60px]">{r.reason}</span>}
              <span className="text-[10px] text-slate-500 whitespace-nowrap shrink-0">{r.createdAt ? `Requested ${fmtTs(r.createdAt)}` : ""}</span>
              <span className="ml-auto" />{r.status !== "rejected" && <button onClick={() => setEditingRequest(r)} className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-hunter-200 text-hunter-700 hover:bg-hunter-50 flex items-center gap-1 shrink-0"><Pencil size={12} />Edit</button>}
              <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="text-xs px-3 py-1.5 min-h-[36px] rounded-sm border border-red-100 text-red-500 hover:bg-red-50 shrink-0" onConfirm={() => { updateRequests(rs => rs.filter(x => x.id !== r.id)); showToast("Leave request deleted", () => updateRequests(rs => rs.some(x => x.id === r.id) ? rs : [...rs, r])); }} />
            </div>
          );
        })}
      </div>
      {editingRequest && <EditRequestModal request={editingRequest} member={members.find(m => m.id === editingRequest.memberId)} labels={labels} onClose={() => setEditingRequest(null)} onSave={handleSaveEdit} validate={async u => { const latest = await refresh(); return latest ? editRequestError(latest, u) : OFFLINE_ERROR; }} />}
    </div>
  );
}
