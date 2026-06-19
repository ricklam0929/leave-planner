import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, X, Users, FileSpreadsheet,
  Tag, Lock, Settings as SettingsIcon, ClipboardList, Pencil, Trash2, Key,
  Download, AlertTriangle, ShieldAlert, Unlock, Clock, CheckCircle2, LogOut, ChevronRight as ChevronRightSm,
} from "lucide-react";
import { loadTable, saveTable, loadSettings, saveSettings } from "./supabaseClient";

const LEAVE_TYPES = {
  A:   { label: "A",   full: "Shift A",            color: "bg-slate-400",  chip: "bg-slate-100 text-slate-600" },
  B:   { label: "B",   full: "Shift B",            color: "bg-slate-400",  chip: "bg-slate-100 text-slate-600" },
  C:   { label: "C",   full: "Shift C",            color: "bg-slate-400",  chip: "bg-slate-100 text-slate-600" },
  OFF: { label: "OFF", full: "Day Off",            color: "bg-slate-500",  chip: "bg-slate-100 text-slate-700" },
  AL:  { label: "AL",  full: "Annual Leave",       color: "bg-green-600",  chip: "bg-green-50 text-green-800" },
  PH:  { label: "PH",  full: "Public Holiday",     color: "bg-amber-500",  chip: "bg-amber-50 text-amber-800" },
  BL:  { label: "BL",  full: "Birthday Leave",     color: "bg-violet-600", chip: "bg-violet-50 text-violet-800" },
  CCL: { label: "CCL", full: "Compassionate Leave", color: "bg-sky-600",    chip: "bg-sky-50 text-sky-800" },
  RO:  { label: "RO",  full: "Rostered Off",       color: "bg-sky-600",    chip: "bg-sky-50 text-sky-800" },
  UPL: { label: "UPL", full: "Unpaid Leave",       color: "bg-sky-600",    chip: "bg-sky-50 text-sky-800" },
};
const LEAVE_KEYS = Object.keys(LEAVE_TYPES);
const NUM_MONTHS = 2;
const LOCK_DAY = 18;
const REPORT_DAY = 15;
const PH_LABEL_COLOR = "#6366F1";
const EVENT_LABEL_COLOR = "#FE6F61";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function pad(n) { return String(n).padStart(2, "0"); }
function toDateStr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseDateStr(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function todayStr() { return toDateStr(new Date()); }
function firstOfNextMonthStr() {
  const d = new Date(); let m = d.getMonth() + 1, y = d.getFullYear();
  if (m > 11) { m = 0; y += 1; } return `${y}-${pad(m + 1)}-01`;
}
function isPHLabel(text) { return typeof text === "string" && text.trim().toUpperCase().startsWith("PH"); }
function getLabelColor(text) { return isPHLabel(text) ? PH_LABEL_COLOR : EVENT_LABEL_COLOR; }
function getLabelBg(text) { return isPHLabel(text) ? "rgba(99,102,241,0.08)" : "rgba(254,111,97,0.08)"; }
function getLabelBorder(text) { return isPHLabel(text) ? "#6366F1" : "#FE6F61"; }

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
function mondayOf(date) { const dow = (date.getDay() + 6) % 7; const m = new Date(date); m.setDate(date.getDate() - dow); return m; }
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
function isApproved(r) { return r.status !== "pending"; }

function ConfirmButton({ onConfirm, label, className = "", confirmLabel = "Yes, confirm", disabled = false }) {
  const [c, setC] = useState(false);
  if (c) return (
    <span className="inline-flex items-center gap-1">
      <button onClick={() => { onConfirm(); setC(false); }} className="text-xs px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white transition">{confirmLabel}</button>
      <button onClick={() => setC(false)} className="text-xs px-2 py-1 rounded-lg border border-slate-200 text-slate-500">Cancel</button>
    </span>
  );
  return <button onClick={() => setC(true)} disabled={disabled} className={`${className}${disabled ? " opacity-40 cursor-not-allowed" : ""}`}>{label}</button>;
}

// ===================== Toast =====================
function ToastContainer({ toasts }) {
  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 pointer-events-none" style={{ maxWidth: "calc(100vw - 40px)" }}>
      {toasts.map(t => (
        <div key={t.id} className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white shadow-lg ${t.type === "error" ? "bg-red-600" : "bg-emerald-900"}`}>
          {t.type === "error" ? <AlertTriangle size={14} className="shrink-0" /> : <CheckCircle2 size={14} className="shrink-0" />}
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ===================== Main App =====================
export default function App() {
  const [members, setMembers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [labels, setLabels] = useState([]);
  const [lockedRanges, setLockedRanges] = useState([]);
  const [settings, setSettings] = useState({ maxSlotsPerDay: 2, managerPassword: "manager123" });
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [view, setView] = useState("calendar");
  const [toasts, setToasts] = useState([]);
  const now = new Date();
  const [baseMonth, setBaseMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestDefaultDate, setRequestDefaultDate] = useState(null);
  const [managerAuthed, setManagerAuthed] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");

  function addToast(message, type = "success") {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }

  useEffect(() => {
    (async () => {
      try {
        try { setMembers(await loadTable("leave_members")); } catch (e) { console.error(e); }
        try { setRequests(await loadTable("leave_requests")); } catch (e) { console.error(e); }
        try { setLabels(await loadTable("leave_labels")); } catch (e) { console.error(e); }
        try { setLockedRanges(await loadTable("leave_locked_ranges")); } catch (e) { console.error(e); }
        try { const s = await loadSettings(); if (s) setSettings(p => ({ ...p, ...s })); } catch (e) { console.error(e); }
      } catch (e) { setLoadError("Could not load saved data."); }
      setLoaded(true);
    })();
  }, []);

  function updateMembers(next) { setMembers(next); saveTable("leave_members", next).catch(e => { console.error(e); addToast("Couldn't save — check your connection.", "error"); }); }
  function updateRequests(next) { setRequests(next); saveTable("leave_requests", next).catch(e => { console.error(e); addToast("Couldn't save — check your connection.", "error"); }); }
  function updateLabels(next) { setLabels(next); saveTable("leave_labels", next).catch(e => { console.error(e); addToast("Couldn't save — check your connection.", "error"); }); }
  function updateLockedRanges(next) { setLockedRanges(next); saveTable("leave_locked_ranges", next).catch(e => { console.error(e); addToast("Couldn't save — check your connection.", "error"); }); }
  function updateSettings(next) { setSettings(next); saveSettings(next).catch(e => { console.error(e); addToast("Couldn't save — check your connection.", "error"); }); }

  const currentYear = new Date().getFullYear();
  const lockedSet = buildLockedSet(lockedRanges);

  function alUsed(memberId, year = currentYear) {
    return requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(year)) && isApproved(r)).length;
  }
  function phUsed(memberId, year = currentYear) {
    return requests.filter(r => r.memberId === memberId && r.type === "PH" && r.date.startsWith(String(year)) && isApproved(r)).length;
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

  const pendingDeletions = requests.filter(r => r.deletionRequested).length;
  const pendingApprovals = requests.filter(r => r.status === "pending").length;
  const totalAlerts = pendingDeletions + pendingApprovals;
  const anyModalOpen = selectedDay || showRequestModal;

  function openRequestForDate(dateStr) {
    setRequestDefaultDate(dateStr); setSelectedDay(null); setSelectedMemberId(null); setShowRequestModal(true);
  }

  if (!loaded) return (
    <div className="min-h-screen flex items-center justify-center p-8" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <div className="text-center text-slate-400">
        <CalendarDays className="w-8 h-8 mx-auto mb-2 animate-pulse" />
        <div className="text-sm">Loading leave planner…</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-800 p-3 sm:p-5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", backgroundColor: "#F8F8F8" }}>
      {loadError && <div className="mb-3 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 max-w-6xl mx-auto">{loadError}</div>}
      <div className="max-w-6xl mx-auto">
        <div className="bg-emerald-900 rounded-2xl p-4 sm:p-5 mb-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="bg-white/15 rounded-xl p-2"><CalendarDays className="w-6 h-6" /></div>
              <div>
                <h1 className="text-lg sm:text-xl font-semibold leading-tight">Team Leave Planner</h1>
                <p className="text-xs text-emerald-100">Plan, request and manage team time off</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setView("calendar")} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${view === "calendar" ? "bg-white text-emerald-800 shadow-sm" : "bg-white/10 text-white hover:bg-white/20 border border-white/20"}`}><CalendarDays size={16} /> Calendar</button>
              <button onClick={() => setView("manager")} className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${view === "manager" ? "bg-white text-emerald-800 shadow-sm" : "bg-white/10 text-white hover:bg-white/20 border border-white/20"}`}>
                <Users size={16} /> Manager
                {totalAlerts > 0 && <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow">{totalAlerts}</span>}
              </button>
            </div>
          </div>
        </div>

        {view === "calendar" && <CalendarView months={months} shiftMonths={shiftMonths} requests={requests} members={members} settings={settings} labels={labels} lockedSet={lockedSet} onDayClick={d => setSelectedDay(d)} />}
        {view === "manager" && <ManagerView members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} labels={labels} updateLabels={updateLabels} lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} settings={settings} updateSettings={updateSettings} authed={managerAuthed} setAuthed={setManagerAuthed} pwInput={pwInput} setPwInput={setPwInput} pwError={pwError} setPwError={setPwError} alUsed={alUsed} phUsed={phUsed} currentYear={currentYear} pendingDeletions={pendingDeletions} pendingApprovals={pendingApprovals} toast={addToast} />}
      </div>

      {selectedDay && <DayModal dateStr={selectedDay} requests={requests} members={members} settings={settings} updateRequests={updateRequests} updateMembers={updateMembers} lockedSet={lockedSet} lockedRanges={lockedRanges} onClose={() => { setSelectedDay(null); setSelectedMemberId(null); }} onSelectMember={id => setSelectedMemberId(id)} selectedMemberId={selectedMemberId} alUsed={alUsed} phUsed={phUsed} allRequests={requests} currentYear={currentYear} onRequestLeave={openRequestForDate} />}
      {showRequestModal && <RequestModal members={members} requests={requests} settings={settings} lockedSet={lockedSet} onClose={() => { setShowRequestModal(false); setRequestDefaultDate(null); }} onSubmit={newEntries => { updateRequests([...requests, ...newEntries]); setShowRequestModal(false); setRequestDefaultDate(null); addToast(`Leave request submitted — pending approval`); }} defaultDate={requestDefaultDate} />}
      <ToastContainer toasts={toasts} />

      {/* FAB hidden when any modal is open */}
      {view === "calendar" && !anyModalOpen && (
        <button onClick={() => { setRequestDefaultDate(null); setShowRequestModal(true); }} className="fixed bottom-5 right-5 bg-emerald-800 hover:brightness-110 text-white rounded-full shadow-lg px-5 py-3 font-semibold text-sm transition flex items-center gap-2">
          <Plus size={18} /> Request Leave
        </button>
      )}
    </div>
  );
}

// ===================== Calendar =====================
function CalendarView({ months, shiftMonths, requests, members, settings, labels, lockedSet, onDayClick }) {
  const [mobileIdx, setMobileIdx] = useState(0);
  return (
    <div>
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          {/* Desktop: shift by 2 months */}
          <button onClick={() => shiftMonths(-NUM_MONTHS)} className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition"><ChevronLeft size={16} /> Prev</button>
          <button onClick={() => shiftMonths(NUM_MONTHS)} className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition">Next <ChevronRight size={16} /></button>
          {/* Mobile: swipe single month */}
          <button onClick={() => { if (mobileIdx > 0) setMobileIdx(0); else shiftMonths(-NUM_MONTHS); setMobileIdx(0); }} className="sm:hidden flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition"><ChevronLeft size={16} /> Prev</button>
          <span className="sm:hidden text-sm font-medium text-slate-600">{MONTH_NAMES[months[mobileIdx]?.month]} {months[mobileIdx]?.year}</span>
          <button onClick={() => { if (mobileIdx < months.length - 1) setMobileIdx(mobileIdx + 1); else { shiftMonths(NUM_MONTHS); setMobileIdx(0); } }} className="sm:hidden flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition">Next <ChevronRight size={16} /></button>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-200 inline-block border border-slate-300"></span> locked</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#6366F1" }}></span> public holiday</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#FE6F61" }}></span> event</span>
          <span className="flex items-center gap-1"><Clock size={12} className="text-amber-500" /> pending approval</span>
        </div>
      </div>
      {/* Desktop: 2-column grid */}
      <div className="hidden sm:grid gap-4 grid-cols-2">
        {months.map(m => <MonthGrid key={`${m.year}-${m.month}`} year={m.year} month={m.month} requests={requests} members={members} settings={settings} labels={labels} lockedSet={lockedSet} onDayClick={onDayClick} />)}
      </div>
      {/* Mobile: single month */}
      <div className="sm:hidden">
        {months[mobileIdx] && <MonthGrid key={`${months[mobileIdx].year}-${months[mobileIdx].month}`} year={months[mobileIdx].year} month={months[mobileIdx].month} requests={requests} members={members} settings={settings} labels={labels} lockedSet={lockedSet} onDayClick={onDayClick} />}
      </div>
      <div className="mt-5 bg-white rounded-xl border border-slate-200 shadow-sm p-3">
        <div className="text-xs font-semibold text-slate-500 mb-2">Leave type legend</div>
        <div className="flex flex-wrap gap-2">
          {LEAVE_KEYS.map(k => (
            <div key={k} className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-100 rounded-full px-2.5 py-1">
              <span className={`w-2.5 h-2.5 rounded-full ${LEAVE_TYPES[k].color}`}></span>
              <span className="text-slate-600 font-medium" title={LEAVE_TYPES[k].full}>{k}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MonthGrid({ year, month, requests, members, settings, labels, lockedSet, onDayClick }) {
  const weeks = getMonthGrid(year, month);
  const today = todayStr();
  const monthLocked = isMonthLocked(year, month);
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5">
        <span className="text-slate-800 text-lg leading-tight" style={{ fontFamily: "'DM Serif Display', serif" }}>{MONTH_NAMES[month]} {year}</span>
        {monthLocked && <Lock size={12} className="text-slate-400" />}
      </div>
      <div className="grid grid-cols-7 text-[10px] sm:text-xs text-slate-400 border-b border-slate-100">
        {DAY_NAMES.map(d => <div key={d} className="text-center py-1 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {weeks.flat().map((date, idx) => {
          const dateStr = toDateStr(date);
          const inMonth = date.getMonth() === month;
          const allDayReqs = requests.filter(r => r.date === dateStr);
          const approvedReqs = allDayReqs.filter(isApproved);
          const pendingCount = allDayReqs.length - approvedReqs.length;
          const used = approvedReqs.length;
          const max = settings.maxSlotsPerDay;
          const isToday = dateStr === today;
          const dayLabels = labels.filter(l => l.date === dateStr);
          const cellLocked = isDateLocked(dateStr, lockedSet);
          const hasAnyLabel = dayLabels.length > 0;
          const isFull = used >= max;
          const isNearFull = used === max - 1 && max > 1;

          let cellBg = "bg-white";
          let cellStyle = {};
          let leftBorderStyle = {};
          if (!inMonth) { cellBg = "bg-slate-50"; }
          else if (cellLocked) { cellBg = "bg-slate-100"; }
          else if (hasAnyLabel) {
            const primary = dayLabels.find(l => isPHLabel(l.text)) || dayLabels[0];
            cellStyle = { backgroundColor: getLabelBg(primary.text) };
            leftBorderStyle = { borderLeftWidth: "3px", borderLeftColor: getLabelBorder(primary.text), borderLeftStyle: "solid" };
          } else if (inMonth && used > 0) {
            if (used > max) cellStyle = { backgroundColor: "rgba(220,38,38,0.10)" };
            else if (used >= max) cellStyle = { backgroundColor: "rgba(217,119,6,0.16)" };
            else cellStyle = { backgroundColor: "rgba(217,119,6,0.07)" };
          }

          // Slot pill colour: green = open, amber = 1 slot left, red = full
          const slotColor = isFull ? "bg-red-500 text-white" : isNearFull ? "bg-amber-400 text-white" : "bg-emerald-100 text-emerald-700";

          return (
            <button key={idx} onClick={() => onDayClick(dateStr)}
              aria-label={`${date.getDate()} ${MONTH_NAMES[month]}, ${used} of ${max} slots used${dayLabels.length > 0 ? ", " + dayLabels.map(l => l.text).join(", ") : ""}`}
              className={`text-left border-b border-r border-slate-100 p-1.5 min-h-[90px] sm:min-h-[110px] flex flex-col gap-0.5 hover:brightness-95 transition ${cellBg} ${isToday ? "ring-1 ring-inset ring-emerald-300" : ""}`}
              style={{ ...cellStyle, ...leftBorderStyle }}>
              <div className="flex items-center justify-between">
                <div className={`text-[11px] sm:text-xs font-medium ${isToday ? "inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-700 text-white" : !inMonth ? "text-slate-300" : cellLocked ? "text-slate-400" : "text-slate-600"}`}>
                  {date.getDate()}
                </div>
                <div className="flex items-center gap-0.5">
                  {pendingCount > 0 && <Clock size={10} className="text-amber-500" />}
                  {cellLocked && inMonth && <Lock size={10} className="text-slate-400" />}
                </div>
              </div>

              {/* Label chips — bumped from 9px to 10px min */}
              {dayLabels.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {dayLabels.map(l => (
                    <div key={l.id} className="text-[10px] px-1 rounded truncate font-medium text-white" style={{ backgroundColor: getLabelColor(l.text) }}>{l.text}</div>
                  ))}
                </div>
              )}

              {/* Leave chips — light bg, colored text, first name + type */}
              <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                {approvedReqs.slice(0, 5).map(r => {
                  const member = members.find(m => m.id === r.memberId);
                  const firstName = member ? member.name.split(" ")[0] : "?";
                  return (
                    <div key={r.id} title={`${member?.name || "?"} — ${LEAVE_TYPES[r.type]?.full || r.type}`} className={`text-[10px] px-1 py-0.5 rounded font-medium min-w-0 ${LEAVE_TYPES[r.type]?.chip || "bg-slate-100 text-slate-600"}`}>
                      <span className="truncate">{firstName}</span>
                    </div>
                  );
                })}
                {approvedReqs.length > 5 && <div className="text-[10px] text-slate-400">+{approvedReqs.length - 5} more</div>}
              </div>

              {/* Slot counter — small corner text */}
              {inMonth && (
                <div className={`text-[10px] font-semibold mt-auto self-end ${isFull ? "text-red-500" : isNearFull ? "text-amber-500" : "text-slate-300"}`}>
                  {used}/{max}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ===================== Passcode Modal =====================
function PasscodeModal({ member, onVerified, onClose, updateMembers, members }) {
  const [mode, setMode] = useState(member.passcode ? "verify" : "setup");
  const [current, setCurrent] = useState(""); const [pass1, setPass1] = useState(""); const [pass2, setPass2] = useState(""); const [error, setError] = useState("");
  const valid = v => /^\d{4,8}$/.test(v);
  function save(c) { updateMembers(members.map(m => m.id === member.id ? { ...m, passcode: c } : m)); }
  function handleVerify() { if (current === member.passcode) { setError(""); onVerified(); } else setError("Incorrect passcode."); }
  function handleSetup() { if (!valid(pass1)) { setError("4–8 digits required."); return; } if (pass1 !== pass2) { setError("Passcodes do not match."); return; } save(pass1); onVerified(); }
  function handleChange() { if (current !== member.passcode) { setError("Current passcode incorrect."); return; } if (!valid(pass1)) { setError("4–8 digits required."); return; } if (pass1 !== pass2) { setError("Do not match."); return; } save(pass1); onVerified(); }
  const inp = "w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200";
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60]" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Key size={16} className="text-emerald-600" />{member.name}'s Passcode</div>
          <button onClick={onClose}><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          {mode === "verify" && <>
            <label className="text-xs font-medium text-slate-500">Enter your passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleVerify} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Unlock</button>
            <button onClick={() => { setMode("change"); setError(""); setPass1(""); setPass2(""); }} className="w-full text-xs text-emerald-700">Change my passcode</button>
          </>}
          {mode === "setup" && <>
            <p className="text-xs text-slate-500">Set a 4–8 digit passcode to protect your leave edits.</p>
            <label className="text-xs font-medium text-slate-500">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            <label className="text-xs font-medium text-slate-500">Confirm</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} placeholder="4-8 digits" />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleSetup} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Set & continue</button>
          </>}
          {mode === "change" && <>
            <label className="text-xs font-medium text-slate-500">Current passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={e => setCurrent(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-500">New passcode</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={e => setPass1(e.target.value.replace(/\D/g, ""))} className={inp} />
            <label className="text-xs font-medium text-slate-500">Confirm new</label>
            <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={e => setPass2(e.target.value.replace(/\D/g, ""))} className={inp} />
            {error && <div className="text-sm text-red-600">{error}</div>}
            <button onClick={handleChange} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Save & continue</button>
            <button onClick={() => { setMode("verify"); setError(""); }} className="w-full text-xs text-slate-400">Back</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// ===================== Edit Request Modal =====================
function EditRequestModal({ request, onSave, onClose }) {
  const [type, setType] = useState(request.type);
  const [reason, setReason] = useState(request.reason || "");
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60]" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Pencil size={16} className="text-emerald-600" />Edit — {request.date}</div>
          <button onClick={onClose}><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div><label className="text-xs font-medium text-slate-500">Leave type</label>
            <select value={type} onChange={e => setType(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200">{LEAVE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
          <div><label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-200" /></div>
          <button onClick={() => onSave({ ...request, type, reason: reason.trim() })} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ===================== Day Modal =====================
function DayModal({ dateStr, requests, members, settings, updateRequests, updateMembers, lockedSet, lockedRanges, onClose, onSelectMember, selectedMemberId, alUsed, phUsed, allRequests, currentYear, onRequestLeave }) {
  const dayRequests = requests.filter(r => r.date === dateStr);
  const approvedCount = dayRequests.filter(isApproved).length;
  const date = parseDateStr(dateStr);
  const niceDate = `${DAY_NAMES[(date.getDay() + 6) % 7]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  const selectedMember = selectedMemberId ? members.find(m => m.id === selectedMemberId) : null;
  const locked = isDateLocked(dateStr, lockedSet);
  const manuallyLocked = !isMonthLocked(date.getFullYear(), date.getMonth()) && lockedSet.has(dateStr);
  const lockReason = manuallyLocked ? (lockedRanges.find(r => parseDateStr(r.end) >= date && parseDateStr(r.start) <= date)?.label) : null;
  const [passcodeFor, setPasscodeFor] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);
  function handleSaveEdit(updated) { updateRequests(allRequests.map(r => r.id === updated.id ? updated : r)); setEditingRequest(null); }
  function toggleDeletionFlag(r) { updateRequests(allRequests.map(x => x.id === r.id ? { ...x, deletionRequested: !x.deletionRequested } : x)); }
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
          <div>
            <div className="font-semibold text-slate-800 flex items-center gap-1.5"><CalendarDays size={16} className="text-emerald-600" />{niceDate}{locked && <Lock size={14} className="text-slate-400" />}</div>
            <div className="text-xs text-slate-400 mt-0.5">{approvedCount}/{settings.maxSlotsPerDay} slots used</div>
            {manuallyLocked && <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><ShieldAlert size={12} />Locked by manager{lockReason ? `: ${lockReason}` : ""}</div>}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 transition"><X size={20} className="text-slate-400" /></button>
        </div>
        {!selectedMember ? (
          <div className="p-4">
            <button onClick={() => onRequestLeave(dateStr)} disabled={locked} className="w-full mb-3 flex items-center justify-center gap-1.5 bg-emerald-800 hover:brightness-110 disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 text-white rounded-xl py-2.5 text-sm font-semibold">
              <Plus size={16} /> Request Leave for this day
            </button>
            {dayRequests.length === 0 ? <div className="text-sm text-slate-400 text-center py-6">No leave planned for this day.</div> : (
              <div className="space-y-2">
                {dayRequests.map(r => {
                  const member = members.find(m => m.id === r.memberId);
                  const pending = r.status === "pending";
                  return (
                    <div key={r.id} className={`flex flex-col p-2.5 rounded-xl border transition ${pending ? "border-amber-200 border-dashed bg-amber-50" : "border-slate-100 hover:border-slate-200"}`}>
                      {/* Clickable row with chevron hint */}
                      <button onClick={() => onSelectMember(r.memberId)} className="flex items-center justify-between text-left w-full group">
                        <span className="font-medium text-slate-700 flex items-center gap-1">{member ? member.name : "Unknown"}{member?.isKeyholder && <Key size={12} className="text-amber-500" />}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
                          <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500 transition" />
                        </div>
                      </button>
                      {pending && <div className="text-xs text-amber-600 mt-1 flex items-center gap-1"><Clock size={12} />Pending manager approval</div>}
                      {r.reason && <div className="text-xs text-slate-400 mt-1">"{r.reason}"</div>}
                      <div className="flex items-center gap-2 mt-2">
                        {locked ? <span className="text-xs text-slate-400 flex items-center gap-1"><Lock size={12} />Locked — contact manager</span> : (
                          <>
                            <button onClick={() => setPasscodeFor(r)} className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center gap-1 min-h-[36px]"><Pencil size={12} />Edit</button>
                            {r.deletionRequested ? (
                              <ConfirmButton label="Deletion pending — cancel?" confirmLabel="Yes, cancel" className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-amber-300 text-amber-600 bg-amber-50" onConfirm={() => toggleDeletionFlag(r)} />
                            ) : (
                              <ConfirmButton label="Ask manager to remove" confirmLabel="Yes, flag for manager" className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-red-200 text-red-500 hover:bg-red-50" onConfirm={() => toggleDeletionFlag(r)} />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="p-4">
            <button onClick={() => onSelectMember(null)} className="text-xs text-emerald-700 mb-3 flex items-center gap-1"><ChevronLeft size={14} />Back</button>
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">{selectedMember.name}{selectedMember.isKeyholder && <Key size={14} className="text-amber-500" />}</div>
            <div className="text-sm text-slate-500 mb-2 bg-slate-50 rounded-lg p-2.5 space-y-1">
              <div className="flex justify-between"><span>AL balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.alBalance || 0) - alUsed(selectedMember.id, currentYear), 0)} left ({alUsed(selectedMember.id, currentYear)} used of {selectedMember.alBalance || 0})</span></div>
              <div className="flex justify-between"><span>PH balance:</span><span className="font-semibold text-slate-700">{Math.max((selectedMember.phBalance || 0) - phUsed(selectedMember.id, currentYear), 0)} left ({phUsed(selectedMember.id, currentYear)} used of {selectedMember.phBalance || 0})</span></div>
            </div>
            <div className="text-xs font-semibold text-slate-500 mb-1">All leave requests this year</div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(currentYear))).sort((a, b) => a.date.localeCompare(b.date)).map(r => (
                <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1 gap-2">
                  <span className="text-slate-600 whitespace-nowrap">{r.date}</span>
                  {r.status === "pending" && <Clock size={12} className="text-amber-500" />}
                  {r.reason && <span className="text-xs text-slate-400 truncate flex-1 text-right">{r.reason}</span>}
                  {r.deletionRequested && <Trash2 size={12} className="text-amber-500" />}
                  <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
                </div>
              ))}
              {allRequests.filter(r => r.memberId === selectedMember.id && r.date.startsWith(String(currentYear))).length === 0 && <div className="text-sm text-slate-400 text-center py-4">No leave requests on record.</div>}
            </div>
          </div>
        )}
      </div>
      {passcodeFor && <PasscodeModal member={members.find(m => m.id === passcodeFor.memberId)} members={members} updateMembers={updateMembers} onClose={() => setPasscodeFor(null)} onVerified={() => { setEditingRequest(passcodeFor); setPasscodeFor(null); }} />}
      {editingRequest && <EditRequestModal request={editingRequest} onClose={() => setEditingRequest(null)} onSave={handleSaveEdit} />}
    </div>
  );
}

// ===================== Request Modal =====================
function RequestModal({ members, requests, settings, lockedSet, onClose, onSubmit, defaultDate }) {
  const initialDate = defaultDate || firstOfNextMonthStr();
  const [memberId, setMemberId] = useState("");
  const [start, setStart] = useState(initialDate);
  const [end, setEnd] = useState(initialDate);
  const [bulkType, setBulkType] = useState("AL");
  const [dayTypes, setDayTypes] = useState({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  const [pendingEntries, setPendingEntries] = useState(null);

  const thisYear = new Date().getFullYear();
  const selectedMember = members.find(m => m.id === memberId);
  const alUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const alRemaining = (selectedMember?.alBalance || 0) - alUsedCount;
  const phUsedCount = selectedMember ? requests.filter(r => r.memberId === memberId && r.type === "PH" && r.date.startsWith(String(thisYear)) && isApproved(r)).length : 0;
  const phRemaining = (selectedMember?.phBalance || 0) - phUsedCount;

  const range = parseDateStr(end) >= parseDateStr(start) ? dateRangeArr(start, end) : [];
  function getType(d) { return dayTypes[d] || bulkType; }
  function setDayType(d, t) { setDayTypes(p => ({ ...p, [d]: t })); }
  function applyBulk() { const n = {}; range.forEach(d => { n[d] = bulkType; }); setDayTypes(n); }

  const alDaysInRange = range.filter(d => getType(d) === "AL").length;
  const phDaysInRange = range.filter(d => getType(d) === "PH").length;

  function buildFinal(entries) {
    return entries.map(e => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, memberId, date: e.date, type: e.type, reason: e.reason, deletionRequested: false, status: e.status }));
  }

  function handleSubmit() {
    setError("");
    if (!memberId) { setError("Please select a team member."); return; }
    if (range.length === 0) { setError("End date must be on or after start date."); return; }
    const lockedDates = range.filter(d => isDateLocked(d, lockedSet));
    if (lockedDates.length) { setError(`Dates locked: ${lockedDates.join(", ")}.`); return; }
    const entries = range.map(d => ({ date: d, type: getType(d), reason: reason.trim() }));
    const existingDates = new Set(requests.filter(r => r.memberId === memberId).map(r => r.date));
    const dupes = entries.filter(e => existingDates.has(e.date)).map(e => e.date);
    if (dupes.length) { setError(`Already has entries on: ${dupes.join(", ")}.`); return; }

    const alReq = entries.filter(e => e.type === "AL").length;
    if (alReq > alRemaining) { setError(`Insufficient AL balance: ${alRemaining} day${alRemaining !== 1 ? "s" : ""} remaining, ${alReq} requested.`); return; }
    const phReq = entries.filter(e => e.type === "PH").length;
    if (phReq > phRemaining) { setError(`Insufficient PH balance: ${phRemaining} day${phRemaining !== 1 ? "s" : ""} remaining, ${phReq} requested.`); return; }

    // Monthly PH cap: max 2 PH days per member per calendar month
    const phByMonth = {};
    entries.filter(e => e.type === "PH").forEach(e => { const ym = e.date.slice(0, 7); phByMonth[ym] = (phByMonth[ym] || 0) + 1; });
    const existingPhByMonth = {};
    requests.filter(r => r.memberId === memberId && r.type === "PH" && isApproved(r)).forEach(r => { const ym = r.date.slice(0, 7); existingPhByMonth[ym] = (existingPhByMonth[ym] || 0) + 1; });
    for (const [ym, count] of Object.entries(phByMonth)) {
      const existing = existingPhByMonth[ym] || 0;
      if (existing + count > 2) { setError(`PH limit exceeded for ${ym}: already used ${existing} day${existing !== 1 ? "s" : ""} this month, max 2 allowed.`); return; }
    }

    const byWeek = {};
    entries.forEach(e => { const k = toDateStr(mondayOf(parseDateStr(e.date))); (byWeek[k] = byWeek[k] || []).push(e); });
    for (const [k, days] of Object.entries(byWeek)) {
      if (days.length >= 5) { const off = days.filter(d => d.type === "OFF").length; if (off < 2) { setError(`Week of ${k}: ${days.length} days, only ${off} set to OFF (need 2).`); return; } }
    }

    const member = members.find(m => m.id === memberId);
    if (member?.isKeyholder) {
      const newDates = entries.map(e => e.date);
      for (const kh of members.filter(m => m.id !== memberId && m.isKeyholder)) {
        const khDates = new Set(requests.filter(r => r.memberId === kh.id && isApproved(r)).map(r => r.date));
        const overlap = newDates.filter(d => khDates.has(d));
        if (overlap.length >= 2) { setError(`Keyholder conflict with ${kh.name}: ${overlap.join(", ")}.`); return; }
      }
    }

    const finalEntries = entries.map(e => {
      const ac = requests.filter(r => r.date === e.date && isApproved(r)).length;
      return { ...e, status: ac >= settings.maxSlotsPerDay ? "pending" : "approved" };
    });
    const pendingDates = finalEntries.filter(e => e.status === "pending");
    if (pendingDates.length > 0) { setPendingEntries(finalEntries); setStep(2); return; }
    onSubmit(buildFinal(finalEntries));
  }

  if (step === 2 && pendingEntries) {
    const pDates = pendingEntries.filter(e => e.status === "pending").map(e => e.date);
    const aDates = pendingEntries.filter(e => e.status === "approved").map(e => e.date);
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
            <div className="font-semibold text-slate-800 flex items-center gap-2"><Clock size={16} className="text-amber-500" />Manager Approval Needed</div>
            <button onClick={onClose}><X size={20} className="text-slate-400" /></button>
          </div>
          <div className="p-4 space-y-3">
            <div className="text-sm text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="font-medium mb-1">{pDates.join(", ")}</div>
              These date{pDates.length !== 1 ? "s" : ""} exceed the slot limit and will be <span className="font-semibold">pending</span> until a manager approves them.
            </div>
            {aDates.length > 0 && <div className="text-sm text-slate-600 bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" /><div>{aDates.join(", ")} will appear on the calendar right away.</div></div>}
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 border border-slate-200 rounded-lg py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Back</button>
              <button onClick={() => onSubmit(buildFinal(pendingEntries))} className="flex-1 bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Confirm & Submit</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cls = "w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400";
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Plus size={16} className="text-emerald-600" />New Leave Request</div>
          <button onClick={onClose}><X size={20} className="text-slate-400" /></button>
        </div>
        <div className="p-4 space-y-3">
          {members.length === 0 && <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">No team members yet. Add them in the Manager page first.</div>}
          <div>
            <label className="text-xs font-medium text-slate-500">Team member</label>
            <select value={memberId} onChange={e => setMemberId(e.target.value)} className={cls}>
              <option value="">Select</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.name}{m.isKeyholder ? " (Keyholder)" : ""}</option>)}
            </select>
          </div>

          {memberId && selectedMember && (
            <div className="bg-slate-50 rounded-lg p-2.5 space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 mb-1">Leave Balance</div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-700 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-600 inline-block"></span>Annual Leave (AL)</span>
                <span className={`text-xs font-semibold ${alDaysInRange > alRemaining ? "text-red-600" : alRemaining === 0 ? "text-amber-600" : "text-emerald-700"}`}>
                  {alRemaining} left{alDaysInRange > 0 ? ` · using ${alDaysInRange}` : ""}{alDaysInRange > alRemaining ? " ⚠ insufficient" : ""}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-700 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>Public Holiday (PH)</span>
                <span className={`text-xs font-semibold ${phDaysInRange > phRemaining ? "text-red-600" : phRemaining === 0 ? "text-amber-600" : "text-emerald-700"}`}>
                  {phRemaining} left{phDaysInRange > 0 ? ` · using ${phDaysInRange}` : ""}{phDaysInRange > phRemaining ? " ⚠ insufficient" : ""}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div><label className="text-xs font-medium text-slate-500">Start date</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className={cls} /></div>
            <div><label className="text-xs font-medium text-slate-500">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className={cls} /></div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1"><label className="text-xs font-medium text-slate-500">Default leave type</label>
              <select value={bulkType} onChange={e => setBulkType(e.target.value)} className={cls}>{LEAVE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
            <button onClick={applyBulk} className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Apply to all</button>
          </div>
          {range.length > 0 && (
            <div>
              <label className="text-xs font-medium text-slate-500">Per-day leave type</label>
              <div className="mt-1 border border-slate-200 rounded-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                {range.map(d => {
                  const date = parseDateStr(d);
                  const dLocked = isDateLocked(d, lockedSet);
                  const ac = requests.filter(r => r.date === d && isApproved(r)).length;
                  const willPend = !dLocked && ac >= settings.maxSlotsPerDay;
                  return (
                    <div key={d} className={`flex items-center justify-between px-3 py-1.5 ${dLocked ? "bg-slate-100" : willPend ? "bg-amber-50" : ""}`}>
                      <span className="text-sm text-slate-600 flex items-center gap-1">{DAY_NAMES[(date.getDay() + 6) % 7]}, {d}{dLocked && <Lock size={12} className="text-slate-400" />}{willPend && <Clock size={12} className="text-amber-500" />}</span>
                      <select value={getType(d)} onChange={e => setDayType(d, e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200">
                        {LEAVE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-1">Grey = locked. Amber = slot full (needs approval). 5+ days in a week = 2 must be OFF.</p>
            </div>
          )}
          <div><label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="e.g. family trip, medical appointment…" className={`${cls} resize-none`} /></div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">{error}</div>}
          <button onClick={handleSubmit} disabled={members.length === 0} className="w-full bg-emerald-800 hover:brightness-110 disabled:bg-slate-300 disabled:bg-none text-white rounded-lg py-2 text-sm font-semibold">Submit Request</button>
        </div>
      </div>
    </div>
  );
}

// ===================== Manager View =====================
const MANAGER_TABS = [
  { id: "dashboard", label: "Dashboard", icon: CalendarDays },
  { id: "reports", label: "Reports & Alerts", icon: FileSpreadsheet },
  { id: "team", label: "Team Members", icon: Users },
  { id: "labels", label: "Calendar Labels", icon: Tag },
  { id: "locked", label: "Locked Dates", icon: Lock },
  { id: "settings", label: "Settings", icon: SettingsIcon },
  { id: "log", label: "All Requests", icon: ClipboardList },
];

function ManagerView({ members, updateMembers, requests, updateRequests, labels, updateLabels, lockedRanges, updateLockedRanges, settings, updateSettings, authed, setAuthed, pwInput, setPwInput, pwError, setPwError, alUsed, phUsed, currentYear, pendingDeletions, pendingApprovals, toast }) {
  const [tab, setTab] = useState("dashboard");
  const totalAlerts = pendingDeletions + pendingApprovals;

  if (!authed) return (
    <div className="max-w-sm mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mt-10">
      <div className="flex items-center gap-2 mb-3"><div className="bg-emerald-50 rounded-lg p-2"><Lock size={18} className="text-emerald-700" /></div><div className="font-semibold text-slate-800">Manager Login</div></div>
      <input type="password" value={pwInput} onChange={e => setPwInput(e.target.value)} placeholder="Enter manager password" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-emerald-200" onKeyDown={e => { if (e.key === "Enter") { if (pwInput === settings.managerPassword) { setAuthed(true); setPwError(""); } else setPwError("Incorrect password."); } }} />
      {pwError && <div className="text-sm text-red-600 mb-2">{pwError}</div>}
      <button onClick={() => { if (pwInput === settings.managerPassword) { setAuthed(true); setPwError(""); } else setPwError("Incorrect password."); }} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold">Log in</button>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        {/* Tab row with fade-right scroll hint */}
        <div className="relative flex-1 min-w-0">
          <div className="flex gap-2 overflow-x-auto pb-1 pr-8">
            {MANAGER_TABS.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.id} onClick={() => setTab(t.id)} className={`relative whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition ${tab === t.id ? "bg-emerald-700 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`}>
                  <Icon size={14} />{t.label}
                  {t.id === "reports" && totalAlerts > 0 && <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow">{totalAlerts}</span>}
                </button>
              );
            })}
          </div>
          {/* Fade edge hint for horizontal scroll */}
          <div className="pointer-events-none absolute right-0 top-0 h-full w-8 bg-gradient-to-l from-slate-50 to-transparent" />
        </div>
        <button onClick={() => { setAuthed(false); setPwInput(""); setPwError(""); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-red-500 transition shrink-0"><LogOut size={14} />Log Out</button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 min-h-[300px]">
        {tab === "dashboard" && <DashboardPanel members={members} requests={requests} alUsed={alUsed} phUsed={phUsed} currentYear={currentYear} pendingApprovals={pendingApprovals} />}
        {tab === "reports" && <ReportsPanel members={members} requests={requests} updateRequests={updateRequests} settings={settings} toast={toast} />}
        {tab === "team" && <TeamPanel members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} alUsed={alUsed} phUsed={phUsed} currentYear={currentYear} labels={labels} toast={toast} />}
        {tab === "labels" && <LabelsPanel labels={labels} updateLabels={updateLabels} members={members} updateMembers={updateMembers} />}
        {tab === "locked" && <LockedDatesPanel lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} />}
        {tab === "settings" && <SettingsPanel settings={settings} updateSettings={updateSettings} />}
        {tab === "log" && <LogPanel members={members} requests={requests} updateRequests={updateRequests} currentYear={currentYear} />}
      </div>
    </div>
  );
}

// ---------- Dashboard ----------
function DashboardPanel({ members, requests, alUsed, phUsed, currentYear, pendingApprovals }) {
  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${pad(today.getMonth() + 1)}`;
  const nextWeekEnd = new Date(today); nextWeekEnd.setDate(today.getDate() + 14);

  const approvedThisMonth = requests.filter(r => r.date.startsWith(thisMonth) && isApproved(r));
  const leaveThisMonth = approvedThisMonth.filter(r => ["AL", "PH", "BL", "CCL", "UPL", "RO"].includes(r.type));

  const upcoming = requests.filter(r => {
    if (!isApproved(r)) return false;
    const d = parseDateStr(r.date);
    return d >= today && d <= nextWeekEnd && ["AL", "PH", "BL", "CCL", "UPL", "RO", "OFF"].includes(r.type);
  }).sort((a, b) => a.date.localeCompare(b.date));

  const upcomingByDate = {};
  upcoming.forEach(r => { if (!upcomingByDate[r.date]) upcomingByDate[r.date] = []; upcomingByDate[r.date].push(r); });

  const alPlanned = (memberId) => requests.filter(r => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(currentYear))).length;
  const highBalance = members.filter(m => {
    const alLeft = (m.alBalance || 0) - alPlanned(m.id);
    return alLeft > 3;
  });

  const typeBreakdown = {};
  leaveThisMonth.forEach(r => { typeBreakdown[r.type] = (typeBreakdown[r.type] || 0) + 1; });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
          <div className="text-2xl font-bold text-emerald-800">{leaveThisMonth.length}</div>
          <div className="text-xs text-emerald-600 mt-0.5">Leave days this month</div>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
          <div className="text-2xl font-bold text-amber-800">{pendingApprovals}</div>
          <div className="text-xs text-amber-600 mt-0.5">Pending approvals</div>
        </div>
        <div className="bg-sky-50 border border-sky-100 rounded-xl p-3">
          <div className="text-2xl font-bold text-sky-800">{Object.keys(upcomingByDate).length}</div>
          <div className="text-xs text-sky-600 mt-0.5">Days with leave (next 2 wks)</div>
        </div>
        <div className={`${highBalance.length > 0 ? "bg-amber-50 border-amber-100" : "bg-slate-50 border-slate-100"} border rounded-xl p-3`}>
          <div className={`text-2xl font-bold ${highBalance.length > 0 ? "text-amber-700" : "text-slate-400"}`}>{highBalance.length}</div>
          <div className={`text-xs mt-0.5 ${highBalance.length > 0 ? "text-amber-600" : "text-slate-400"}`}>{"Need to plan AL (>3 days left)"}</div>
        </div>
      </div>

      {Object.keys(typeBreakdown).length > 0 && (
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
          <div className="text-xs font-semibold text-slate-500 mb-2">This month by type</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(typeBreakdown).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
              <div key={type} className={`flex items-center gap-1.5 text-xs rounded-full px-2.5 py-1 font-medium ${LEAVE_TYPES[type]?.chip || "bg-slate-100 text-slate-600"}`}>
                <span className={`w-2 h-2 rounded-full ${LEAVE_TYPES[type]?.color || "bg-slate-400"}`}></span>
                {LEAVE_TYPES[type]?.full || type}: {count}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="text-xs font-semibold text-slate-500 mb-2">Upcoming leave (next 2 weeks)</div>
        {Object.keys(upcomingByDate).length === 0 ? (
          <div className="text-xs text-slate-400 py-2">No upcoming leave scheduled.</div>
        ) : (
          <div className="space-y-1.5">
            {Object.entries(upcomingByDate).map(([date, reqs]) => {
              const d = parseDateStr(date);
              const dayName = DAY_NAMES[(d.getDay() + 6) % 7];
              const isToday = date === todayStr();
              return (
                <div key={date} className="flex items-start gap-2 text-xs">
                  <div className={`w-20 shrink-0 font-medium ${isToday ? "text-emerald-700" : "text-slate-500"}`}>
                    {isToday ? "Today" : `${dayName} ${d.getDate()}/${d.getMonth() + 1}`}
                  </div>
                  <div className="flex flex-wrap gap-1 flex-1">
                    {reqs.map(r => {
                      const m = members.find(mm => mm.id === r.memberId);
                      return (
                        <span key={r.id} className={`px-2 py-0.5 rounded-full font-medium ${LEAVE_TYPES[r.type]?.chip || "bg-slate-100 text-slate-600"}`}>
                          {m?.name?.split(" ")[0] || "?"} ({r.type})
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {highBalance.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
          <div className="text-xs font-semibold text-amber-700 mb-2">{"H2 AL warning — still >3 days unplanned"}</div>
          <div className="space-y-1">
            {highBalance.map(m => {
              const left = (m.alBalance || 0) - alPlanned(m.id);
              return (
                <div key={m.id} className="flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-medium">{m.name}</span>
                  <span className="font-bold text-amber-700">{left} day{left !== 1 ? "s" : ""} unplanned</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="text-xs font-semibold text-slate-500 mb-2">AL balance summary</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="text-left py-1.5 font-medium">Name</th>
                <th className="text-right py-1.5 font-medium">Initial</th>
                <th className="text-right py-1.5 font-medium">Planned</th>
                <th className="text-right py-1.5 font-medium">Remaining</th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => {
                const initial = m.alBalance || 0;
                const planned = alPlanned(m.id);
                const remaining = initial - planned;
                return (
                  <tr key={m.id} className="border-b border-slate-50">
                    <td className="py-1.5 font-medium text-slate-700">{m.name}</td>
                    <td className="py-1.5 text-right text-slate-500">{initial}</td>
                    <td className="py-1.5 text-right text-slate-500">{planned}</td>
                    <td className={`py-1.5 text-right font-bold ${remaining > 3 ? "text-amber-600" : remaining <= 0 ? "text-red-500" : "text-emerald-600"}`}>{remaining}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- Reports & Alerts ----------
function ReportsPanel({ members, requests, updateRequests, settings, toast }) {
  const today = new Date();
  const opts = [0, 1, 2].map(offset => { let m = today.getMonth() + offset, y = today.getFullYear(); while (m > 11) { m -= 12; y += 1; } return { year: y, month: m, label: `${MONTH_NAMES[m]} ${y}` }; });
  const [ri, setRi] = useState(1);
  const rm = opts[ri];
  const due = REPORT_DAY - today.getDate();
  let ds, dc, db;
  if (due > 0) { ds = `Due in ${due} day${due !== 1 ? "s" : ""} (by the ${REPORT_DAY}th)`; dc = "text-slate-600"; db = "bg-slate-50 border-slate-100"; }
  else if (due === 0) { ds = `Due today (the ${REPORT_DAY}th)`; dc = "text-amber-700"; db = "bg-amber-50 border-amber-100"; }
  else { ds = `Overdue by ${-due} day${-due !== 1 ? "s" : ""}`; dc = "text-red-700"; db = "bg-red-50 border-red-100"; }
  const pdel = requests.filter(r => r.deletionRequested);
  const pappr = requests.filter(r => r.status === "pending");
  const [selAppr, setSelAppr] = useState(new Set());
  const [selDel, setSelDel] = useState(new Set());
  function toggle(fn, id) { fn(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  function approveSelected() { const n = selAppr.size; updateRequests(requests.map(r => selAppr.has(r.id) ? { ...r, status: "approved" } : r)); setSelAppr(new Set()); toast?.(`${n} request${n !== 1 ? "s" : ""} approved`); }
  function rejectSelected() { const n = selAppr.size; updateRequests(requests.filter(r => !selAppr.has(r.id))); setSelAppr(new Set()); toast?.(`${n} request${n !== 1 ? "s" : ""} rejected`); }
  function approveAll() { const n = requests.filter(r => r.status === "pending").length; updateRequests(requests.map(r => r.status === "pending" ? { ...r, status: "approved" } : r)); setSelAppr(new Set()); toast?.(`${n} pending request${n !== 1 ? "s" : ""} approved`); }
  function deleteSelected() { const n = selDel.size; updateRequests(requests.filter(r => !selDel.has(r.id))); setSelDel(new Set()); toast?.(`${n} request${n !== 1 ? "s" : ""} deleted`); }
  function keepSelected() { updateRequests(requests.map(r => selDel.has(r.id) ? { ...r, deletionRequested: false } : r)); setSelDel(new Set()); toast?.("Deletion requests cleared"); }
  function deleteAll() { const n = requests.filter(r => r.deletionRequested).length; updateRequests(requests.filter(r => !r.deletionRequested)); setSelDel(new Set()); toast?.(`${n} request${n !== 1 ? "s" : ""} deleted`); }
  const ms = `${rm.year}-${pad(rm.month + 1)}`;
  const mr = requests.filter(r => r.date.startsWith(ms)).sort((a, b) => a.date.localeCompare(b.date));
  function exportXL() {
    const rows = mr.map(r => { const m = members.find(mm => mm.id === r.memberId); return { Date: r.date, Member: m ? m.name : "Unknown", Type: r.type, Reason: r.reason || "", Status: r.status === "pending" ? "Pending approval" : "Approved" }; });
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
        <div className="border border-amber-200 bg-amber-50 rounded-xl p-3">
          <div className="font-semibold text-amber-700 mb-2 flex items-center gap-1.5"><Clock size={16} />Pending Leave Approvals ({pappr.length})</div>
          <p className="text-xs text-amber-600 mb-2">These requests exceed the daily slot limit. Approve to add to calendar or reject to remove.</p>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button onClick={approveSelected} disabled={selAppr.size === 0} className={`text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-1.5 flex items-center gap-1 min-h-[36px] ${selAppr.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}><CheckCircle2 size={12} />Approve Selected ({selAppr.size})</button>
            <ConfirmButton label={`Reject Selected (${selAppr.size})`} confirmLabel="Yes, reject selected" disabled={selAppr.size === 0} className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 min-h-[36px] text-slate-600 hover:bg-slate-50" onConfirm={rejectSelected} />
            <button onClick={approveAll} className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-1.5 min-h-[36px] flex items-center gap-1"><CheckCircle2 size={12} />Approve All</button>
          </div>
          <div className="space-y-2">
            {pappr.map(r => {
              const m = members.find(mm => mm.id === r.memberId); const ac = requests.filter(x => x.date === r.date && isApproved(x)).length; return (
                <div key={r.id} className="flex items-center gap-2 border border-amber-100 bg-white rounded-lg p-2 text-sm">
                  <input type="checkbox" checked={selAppr.has(r.id)} onChange={() => toggle(setSelAppr, r.id)} className="accent-emerald-700" />
                  <div className="flex-1">
                    <div className="font-medium text-slate-700">{m ? m.name : "Unknown"} — {r.date} <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ml-1 ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span></div>
                    {r.reason && <div className="text-xs text-slate-400">"{r.reason}"</div>}
                    <div className="text-xs text-slate-400">{ac}/{settings.maxSlotsPerDay} approved on this day</div>
                  </div>
                  <button onClick={() => { updateRequests(requests.map(x => x.id === r.id ? { ...x, status: "approved" } : x)); toast?.("Request approved"); }} className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-1.5 min-h-[36px] flex items-center gap-1"><CheckCircle2 size={12} />Approve</button>
                  <ConfirmButton label="Reject" confirmLabel="Yes, reject" className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 min-h-[36px] text-slate-600" onConfirm={() => { updateRequests(requests.filter(x => x.id !== r.id)); toast?.("Request rejected"); }} />
                </div>
              );
            })}
          </div>
        </div>
      )}
      {pdel.length > 0 && (
        <div className="border border-amber-200 bg-amber-50 rounded-xl p-3">
          <div className="font-semibold text-amber-700 mb-2 flex items-center gap-1.5"><AlertTriangle size={16} />Pending Deletion Requests ({pdel.length})</div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <ConfirmButton label={`Delete Selected (${selDel.size})`} confirmLabel="Yes, delete selected" disabled={selDel.size === 0} className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-3 py-1.5 min-h-[36px]" onConfirm={deleteSelected} />
            <button onClick={keepSelected} disabled={selDel.size === 0} className={`text-xs border border-slate-200 rounded-lg px-3 py-1.5 min-h-[36px] text-slate-600 hover:bg-slate-50 ${selDel.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}>Keep Selected ({selDel.size})</button>
            <ConfirmButton label="Delete All" confirmLabel="Yes, delete all" className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-3 py-1.5 min-h-[36px]" onConfirm={deleteAll} />
          </div>
          <div className="space-y-2">
            {pdel.map(r => {
              const m = members.find(mm => mm.id === r.memberId); return (
                <div key={r.id} className="flex items-center gap-2 border border-amber-100 bg-white rounded-lg p-2 text-sm">
                  <input type="checkbox" checked={selDel.has(r.id)} onChange={() => toggle(setSelDel, r.id)} className="accent-emerald-700" />
                  <div className="flex-1">
                    <div className="font-medium text-slate-700">{m ? m.name : "Unknown"} — {r.date} <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ml-1 ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span></div>
                    {r.reason && <div className="text-xs text-slate-400">"{r.reason}"</div>}
                  </div>
                  <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-3 py-1.5 min-h-[36px]" onConfirm={() => { updateRequests(requests.filter(x => x.id !== r.id)); toast?.("Request deleted"); }} />
                  <button onClick={() => updateRequests(requests.map(x => x.id === r.id ? { ...x, deletionRequested: false } : x))} className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 min-h-[36px] text-slate-600 hover:bg-slate-50">Keep</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5"><FileSpreadsheet size={16} className="text-emerald-600" />Monthly Report</div>
          <select value={ri} onChange={e => setRi(Number(e.target.value))} className="border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200">{opts.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
        </div>
        <div className={`text-sm mb-3 rounded-lg border px-3 py-2 ${dc} ${db}`}>Report for {opts[1].label}: {ds}.</div>
        <div className="flex justify-end mb-2"><button onClick={exportXL} className="text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-1.5 font-medium flex items-center gap-1.5 min-h-[36px]"><Download size={14} />Export {rm.label} to Excel</button></div>
        <div className="max-h-72 overflow-y-auto border border-slate-100 rounded-xl">
          {mr.length === 0 ? <div className="text-sm text-slate-400 text-center py-3">No requests yet for {rm.label}.</div> : (
            <div className="space-y-1 p-2">
              {mr.map(r => {
                const m = members.find(mm => mm.id === r.memberId); return (
                  <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
                    <span className="text-slate-600 whitespace-nowrap">{r.date}</span>
                    <span className="text-slate-700 font-medium whitespace-nowrap">{m ? m.name : "Unknown"}</span>
                    {r.status === "pending" && <Clock size={12} className="text-amber-500" />}
                    {r.reason && <span className="text-xs text-slate-400 truncate flex-1">{r.reason}</span>}
                    <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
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
function TeamPanel({ members, updateMembers, requests, updateRequests, alUsed, phUsed, currentYear, labels, toast }) {
  const [newName, setNewName] = useState("");
  const [newAl, setNewAl] = useState(14);
  const [editingNameId, setEditingNameId] = useState(null);
  const [editingNameVal, setEditingNameVal] = useState("");
  function startEditName(m) { setEditingNameId(m.id); setEditingNameVal(m.name); }
  function commitName(id) { const v = editingNameVal.trim(); if (v) { updateMembers(members.map(m => m.id === id ? { ...m, name: v } : m)); toast?.("Name updated"); } setEditingNameId(null); }
  function addMember() {
    if (!newName.trim()) return;
    const nowYM = new Date().getFullYear() + "-" + pad(new Date().getMonth() + 1);
    const phCount = labels.filter(l => isPHLabel(l.text) && l.date >= nowYM + "-01").length;
    const m = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: newName.trim(), alBalance: Number(newAl) || 0, phBalance: phCount, isKeyholder: false, passcode: null };
    updateMembers([...members, m]); setNewName(""); setNewAl(14); toast?.(`${m.name} added to team`);
  }
  function updateAlBal(id, v) { updateMembers(members.map(m => m.id === id ? { ...m, alBalance: Number(v) || 0 } : m)); }
  function updatePhBal(id, v) { updateMembers(members.map(m => m.id === id ? { ...m, phBalance: Number(v) || 0 } : m)); }
  function toggleKH(id) { updateMembers(members.map(m => m.id === id ? { ...m, isKeyholder: !m.isKeyholder } : m)); }
  function resetPC(id) { updateMembers(members.map(m => m.id === id ? { ...m, passcode: null } : m)); toast?.("Passcode reset"); }
  function removeMember(id) { const name = members.find(m => m.id === id)?.name; updateMembers(members.filter(m => m.id !== id)); updateRequests(requests.filter(r => r.memberId !== id)); toast?.(`${name || "Member"} removed`); }
  const inp = "border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 w-16";
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Users size={16} className="text-emerald-600" />Team Members ({currentYear})</div>
      <div className="space-y-2">
        {members.map(m => {
          const au = alUsed(m.id, currentYear); const pu = phUsed(m.id, currentYear);
          const ar = Math.max((m.alBalance || 0) - au, 0); const pr = Math.max((m.phBalance || 0) - pu, 0);
          return (
            <div key={m.id} className="border border-slate-100 rounded-xl p-2.5 hover:border-slate-200 transition">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                {editingNameId === m.id ? (
                  <input autoFocus value={editingNameVal} onChange={e => setEditingNameVal(e.target.value)} onBlur={() => commitName(m.id)} onKeyDown={e => { if (e.key === "Enter") commitName(m.id); if (e.key === "Escape") setEditingNameId(null); }} className="flex-1 font-medium text-slate-700 text-sm min-w-[100px] border-b border-emerald-400 focus:outline-none bg-transparent" />
                ) : (
                  <button onClick={() => startEditName(m)} className="flex-1 font-medium text-slate-700 text-sm min-w-[100px] text-left hover:text-emerald-700 flex items-center gap-1 group"><span>{m.name}</span><Pencil size={11} className="opacity-0 group-hover:opacity-40 transition" /></button>
                )}
                <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                  <input type="checkbox" checked={!!m.isKeyholder} onChange={() => toggleKH(m.id)} className="accent-emerald-700" /><Key size={12} className={m.isKeyholder ? "text-amber-500" : "text-slate-300"} /> <span title="Keyholder">KH</span>
                </label>
                <span className={`text-xs flex items-center gap-1 ${m.passcode ? "text-green-600" : "text-slate-400"}`}>{m.passcode ? <Lock size={12} /> : <Unlock size={12} />}{m.passcode ? "set" : "none"}</span>
                {m.passcode && <ConfirmButton label="Reset PC" title="Reset Passcode" confirmLabel="Yes, reset" className="text-xs px-2 py-1.5 min-h-[36px] rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" onConfirm={() => resetPC(m.id)} />}
                <ConfirmButton label="Remove" confirmLabel="Yes, remove" className="text-xs px-2 py-1.5 min-h-[36px] text-red-500 hover:text-red-700 border border-red-100 rounded-lg hover:bg-red-50" onConfirm={() => removeMember(m.id)} />
              </div>
              <div className="flex items-center gap-4 flex-wrap text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-600 inline-block"></span>
                  <span className="text-slate-500 font-medium">AL:</span>
                  <input type="number" value={m.alBalance || 0} onChange={e => updateAlBal(m.id, e.target.value)} className={inp} />
                  <span className="text-slate-400">({au} used · <span className={ar === 0 ? "text-red-500 font-semibold" : "text-emerald-700 font-semibold"}>{ar} left</span>)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>
                  <span className="text-slate-500 font-medium">PH:</span>
                  <input type="number" value={m.phBalance || 0} onChange={e => updatePhBal(m.id, e.target.value)} className={inp} />
                  <span className="text-slate-400">({pu} used · <span className={pr === 0 ? "text-red-500 font-semibold" : "text-emerald-700 font-semibold"}>{pr} left</span>)</span>
                </div>
              </div>
            </div>
          );
        })}
        {members.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No team members yet.</div>}
      </div>
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
        <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && addMember()} placeholder="New team member name" className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200" />
        <div className="flex items-center gap-1"><span className="text-xs text-slate-500">AL</span><input type="number" value={newAl} onChange={e => setNewAl(e.target.value)} className="w-16 border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200" /></div>
        <button onClick={addMember} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[40px]"><Plus size={14} />Add</button>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-400 flex-1">PH balance is set to remaining PH days in the year (based on PH labels from this month onwards) when a member is added. KH = Keyholder. PC = Passcode.</p>
        <ConfirmButton
          label="Reset all PH to 11"
          confirmLabel="Yes, reset all"
          className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 whitespace-nowrap"
          onConfirm={() => updateMembers(members.map(m => ({ ...m, phBalance: 11 })))}
        />
      </div>
    </div>
  );
}

// ---------- Calendar Labels ----------
function LabelsPanel({ labels, updateLabels, members, updateMembers }) {
  const [labelDate, setLabelDate] = useState(todayStr());
  const [labelText, setLabelText] = useState("");
  const isph = isPHLabel(labelText);
  function addLabel() {
    if (!labelText.trim() || !labelDate) return;
    const text = labelText.trim();
    updateLabels([...labels, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: labelDate, text }]);
    // PH balance is not auto-incremented by labels — managed via entitlement per member
    setLabelText("");
  }
  function removeLabel(id) {
    const label = labels.find(l => l.id === id);
    updateLabels(labels.filter(l => l.id !== id));
    // PH balance is not auto-decremented by label removal
  }
  const cls = "w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200";
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5"><Tag size={16} className="text-emerald-600" />Calendar Labels</div>
      <p className="text-xs text-slate-400 mb-3">Labels starting with <span className="font-medium">"PH"</span> (e.g. "PH - Christmas Day") are Public Holidays — they appear highlighted on the calendar. PH balances are managed separately per member. All other labels are Event labels.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-500">Date</label><input type="date" value={labelDate} onChange={e => setLabelDate(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[160px]">
          <label className="text-xs font-medium text-slate-500">Label text</label>
          <input value={labelText} onChange={e => setLabelText(e.target.value)} placeholder='e.g. "PH - Christmas Day" or "Stocktake"' className={cls} />
          {labelText.trim() && <div className="mt-1 text-xs px-2 py-1 rounded inline-flex items-center gap-1.5 text-white font-medium" style={{ backgroundColor: getLabelColor(labelText) }}>{isph ? "🏖 Public Holiday label" : "📅 Event label"}</div>}
        </div>
        <button onClick={addLabel} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[40px]"><Plus size={14} />Add</button>
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto">
        {[...labels].sort((a, b) => a.date.localeCompare(b.date)).map(l => (
          <div key={l.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
            <span className="text-slate-600 whitespace-nowrap">{l.date}</span>
            <span className="flex items-center gap-1.5 flex-1 ml-1">
              <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: getLabelColor(l.text) }}></span>
              <span className="text-slate-700 truncate">{l.text}</span>
              {isPHLabel(l.text) && <span className="text-xs text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-full px-1.5 py-0.5 shrink-0">PH</span>}
            </span>
            <button onClick={() => removeLabel(l.id)} className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-red-100 text-red-500 hover:bg-red-50">Remove</button>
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
  const cls = "w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200";
  function addRange() {
    setError("");
    if (!start || !end) { setError("Please select both dates."); return; }
    if (parseDateStr(end) < parseDateStr(start)) { setError("End must be on or after start."); return; }
    updateLockedRanges([...lockedRanges, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, start, end, label: label.trim() }]);
    setLabel("");
  }
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Lock size={16} className="text-emerald-600" />Locked Dates</div>
      <p className="text-xs text-slate-400 mb-3">Lock specific dates to prevent leave requests. Locked dates appear greyed out on the calendar.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div><label className="text-xs font-medium text-slate-500">Start date</label><input type="date" value={start} onChange={e => setStart(e.target.value)} className={cls} /></div>
        <div><label className="text-xs font-medium text-slate-500">End date</label><input type="date" value={end} onChange={e => setEnd(e.target.value)} className={cls} /></div>
        <div className="flex-1 min-w-[140px]"><label className="text-xs font-medium text-slate-500">Reason (optional)</label><input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Year-end sale period" className={cls} /></div>
        <button onClick={addRange} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold flex items-center gap-1 min-h-[40px]"><Lock size={14} />Lock</button>
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2 mb-3">{error}</div>}
      <div className="space-y-1 max-h-72 overflow-y-auto">
        {[...lockedRanges].sort((a, b) => a.start.localeCompare(b.start)).map(r => {
          const count = dateRangeArr(r.start, r.end).length;
          return (
            <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
              <span className="text-slate-600 whitespace-nowrap flex items-center gap-1"><Lock size={12} className="text-slate-400" />{r.start === r.end ? r.start : `${r.start} → ${r.end}`}</span>
              <span className="text-xs text-slate-400">{count} day{count !== 1 ? "s" : ""}</span>
              {r.label && <span className="text-slate-700 flex-1 truncate">{r.label}</span>}
              <button onClick={() => updateLockedRanges(lockedRanges.filter(x => x.id !== r.id))} className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-red-100 text-red-500 hover:bg-red-50">Remove</button>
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
  const cls = "border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200";
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><SettingsIcon size={16} className="text-emerald-600" />Settings</div>
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-slate-600">Max approved requests per day before manager approval required:</label>
        <input type="number" min="1" value={settings.maxSlotsPerDay} onChange={e => updateSettings({ ...settings, maxSlotsPerDay: Math.max(1, Number(e.target.value) || 1) })} className={`${cls} w-20`} />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-sm text-slate-600">Change manager password:</label>
        <input type="text" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" className={`${cls} flex-1 min-w-[140px]`} />
        <button onClick={() => { if (pw.trim()) { updateSettings({ ...settings, managerPassword: pw.trim() }); setPw(""); } }} className="bg-slate-600 hover:bg-slate-700 text-white rounded-lg px-3 py-1.5 min-h-[36px] text-sm font-medium">Update</button>
      </div>
      <p className="text-xs text-slate-400 mt-4">Auto-lock: months lock from the {LOCK_DAY}th of the prior month. Report: next month due by the {REPORT_DAY}th. Use Locked Dates tab for specific date blocking.</p>
    </div>
  );
}

// ---------- All Requests ----------
function LogPanel({ members, requests, updateRequests, currentYear }) {
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><ClipboardList size={16} className="text-emerald-600" />All Leave Requests ({currentYear})</div>
      <div className="max-h-[480px] overflow-y-auto space-y-1">
        {requests.filter(r => r.date.startsWith(String(currentYear))).sort((a, b) => a.date.localeCompare(b.date)).map(r => {
          const m = members.find(mm => mm.id === r.memberId);
          return (
            <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
              <span className="text-slate-600 whitespace-nowrap">{r.date}</span>
              <span className="text-slate-700 font-medium whitespace-nowrap">{m ? m.name : "Unknown"}</span>
              {r.status === "pending" && <Clock size={12} className="text-amber-500" />}
              {r.reason && <span className="text-xs text-slate-400 truncate flex-1">{r.reason}</span>}
              {r.deletionRequested && <Trash2 size={12} className="text-amber-500" />}
              <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
              <ConfirmButton label="Delete" confirmLabel="Yes, delete" className="text-xs px-3 py-1.5 min-h-[36px] rounded-lg border border-red-100 text-red-500 hover:bg-red-50 ml-2" onConfirm={() => updateRequests(requests.filter(x => x.id !== r.id))} />
            </div>
          );
        })}
        {requests.filter(r => r.date.startsWith(String(currentYear))).length === 0 && <div className="text-sm text-slate-400 text-center py-3">No leave requests recorded yet.</div>}
      </div>
    </div>
  );
}
