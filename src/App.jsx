import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, X, Users, FileSpreadsheet,
  Tag, Lock, Settings as SettingsIcon, ClipboardList, Pencil, Trash2, Key,
  Download, AlertTriangle, ShieldAlert, Unlock, Clock, CheckCircle2, LogOut,
} from "lucide-react";
import { loadTable, saveTable, loadSettings, saveSettings } from "./supabaseClient";

const LEAVE_TYPES = {
  A: { label: "A", color: "bg-purple-500" },
  B: { label: "B", color: "bg-pink-500" },
  C: { label: "C", color: "bg-fuchsia-500" },
  OFF: { label: "OFF", color: "bg-slate-400" },
  AL: { label: "AL", color: "bg-blue-500" },
  PH: { label: "PH", color: "bg-red-500" },
  BL: { label: "BL", color: "bg-green-500" },
  CCL: { label: "CCL", color: "bg-teal-500" },
  RO: { label: "RO", color: "bg-amber-500" },
  UPL: { label: "UPL", color: "bg-orange-500" },
};
const LEAVE_KEYS = Object.keys(LEAVE_TYPES);
const NUM_MONTHS = 2;
const LOCK_DAY = 18;
const REPORT_DAY = 15;
const LABEL_COLOR = "#FE6F61";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function pad(n) { return String(n).padStart(2, "0"); }
function toDateStr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseDateStr(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function todayStr() { return toDateStr(new Date()); }

function firstOfNextMonthStr() {
  const d = new Date();
  let m = d.getMonth() + 1, y = d.getFullYear();
  if (m > 11) { m = 0; y += 1; }
  return `${y}-${pad(m + 1)}-01`;
}

function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);
  const weeks = [];
  for (let w = 0; w < 6; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + w * 7 + d);
      week.push(date);
    }
    weeks.push(week);
  }
  while (weeks.length > 0) {
    const lastWeek = weeks[weeks.length - 1];
    if (lastWeek.every((d) => d.getMonth() !== month)) weeks.pop();
    else break;
  }
  return weeks;
}

function mondayOf(date) {
  const dow = (date.getDay() + 6) % 7;
  const monday = new Date(date);
  monday.setDate(date.getDate() - dow);
  return monday;
}

function dateRangeArr(startStr, endStr) {
  const start = parseDateStr(startStr), end = parseDateStr(endStr);
  const arr = [];
  let cur = new Date(start);
  while (cur <= end) {
    arr.push(toDateStr(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return arr;
}

function isMonthLocked(year, month) {
  const today = new Date();
  const cy = today.getFullYear(), cm = today.getMonth(), cd = today.getDate();
  const targetIndex = year * 12 + month;
  const currentIndex = cy * 12 + cm;
  if (targetIndex <= currentIndex) return true;
  if (targetIndex === currentIndex + 1 && cd >= LOCK_DAY) return true;
  return false;
}

function isDateLocked(dateStr, lockedSet) {
  const d = parseDateStr(dateStr);
  if (isMonthLocked(d.getFullYear(), d.getMonth())) return true;
  return lockedSet ? lockedSet.has(dateStr) : false;
}

function buildLockedSet(ranges) {
  const set = new Set();
  (ranges || []).forEach((r) => {
    if (r.start && r.end && parseDateStr(r.end) >= parseDateStr(r.start)) {
      dateRangeArr(r.start, r.end).forEach((d) => set.add(d));
    }
  });
  return set;
}

function isApproved(r) { return r.status !== "pending"; }

function ConfirmButton({ onConfirm, label, className = "", confirmLabel = "Yes, confirm", disabled = false }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button onClick={() => { onConfirm(); setConfirming(false); }} className="text-xs px-2 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white transition shadow-sm">{confirmLabel}</button>
        <button onClick={() => setConfirming(false)} className="text-xs px-2 py-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition">Cancel</button>
      </span>
    );
  }
  return <button onClick={() => setConfirming(true)} disabled={disabled} className={`${className} ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}>{label}</button>;
}

export default function App() {
  const [members, setMembers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [labels, setLabels] = useState([]);
  const [lockedRanges, setLockedRanges] = useState([]);
  const [settings, setSettings] = useState({ maxSlotsPerDay: 2, managerPassword: "manager123" });
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [view, setView] = useState("calendar");
  const now = new Date();
  const [baseMonth, setBaseMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestDefaultDate, setRequestDefaultDate] = useState(null);

  const [managerAuthed, setManagerAuthed] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        try { setMembers(await loadTable("leave_members")); } catch (e) { console.error(e); }
        try { setRequests(await loadTable("leave_requests")); } catch (e) { console.error(e); }
        try { setLabels(await loadTable("leave_labels")); } catch (e) { console.error(e); }
        try { setLockedRanges(await loadTable("leave_locked_ranges")); } catch (e) { console.error(e); }
        try {
          const s = await loadSettings();
          if (s) setSettings((prev) => ({ ...prev, ...s }));
        } catch (e) { console.error(e); }
      } catch (e) {
        setLoadError("Could not load saved data, starting fresh.");
      }
      setLoaded(true);
    })();
  }, []);

  function updateMembers(next) {
    setMembers(next);
    saveTable("leave_members", next).catch((e) => console.error("save members failed", e));
  }
  function updateRequests(next) {
    setRequests(next);
    saveTable("leave_requests", next).catch((e) => console.error("save requests failed", e));
  }
  function updateLabels(next) {
    setLabels(next);
    saveTable("leave_labels", next).catch((e) => console.error("save labels failed", e));
  }
  function updateLockedRanges(next) {
    setLockedRanges(next);
    saveTable("leave_locked_ranges", next).catch((e) => console.error("save locked ranges failed", e));
  }
  function updateSettings(next) {
    setSettings(next);
    saveSettings(next).catch((e) => console.error("save settings failed", e));
  }

  const currentYear = new Date().getFullYear();
  const lockedSet = buildLockedSet(lockedRanges);

  function alUsed(memberId, year = currentYear) {
    return requests.filter(
      (r) => r.memberId === memberId && r.type === "AL" && r.date.startsWith(String(year)) && isApproved(r)
    ).length;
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

  const pendingDeletions = requests.filter((r) => r.deletionRequested).length;
  const pendingApprovals = requests.filter((r) => r.status === "pending").length;
  const totalAlerts = pendingDeletions + pendingApprovals;

  function openRequestForDate(dateStr) {
    setRequestDefaultDate(dateStr);
    setSelectedDay(null);
    setSelectedMemberId(null);
    setShowRequestModal(true);
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center text-slate-400">
          <CalendarDays className="w-8 h-8 mx-auto mb-2 animate-pulse" />
          <div className="text-sm">Loading leave planner…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-3 sm:p-5">
      {loadError && <div className="mb-3 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 max-w-6xl mx-auto">{loadError}</div>}
      <div className="max-w-6xl mx-auto">

        <div className="bg-gradient-to-r from-emerald-800 to-green-900 rounded-2xl p-4 sm:p-5 mb-4 shadow-md">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="bg-white/15 rounded-xl p-2">
                <CalendarDays className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold leading-tight">Team Leave Planner</h1>
                <p className="text-xs text-emerald-100">Plan, request and manage team time off</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setView("calendar")}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${view === "calendar" ? "bg-white text-emerald-800 shadow-sm" : "bg-white/10 text-white hover:bg-white/20 border border-white/20"}`}
              ><CalendarDays size={16} /> Calendar</button>
              <button
                onClick={() => setView("manager")}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${view === "manager" ? "bg-white text-emerald-800 shadow-sm" : "bg-white/10 text-white hover:bg-white/20 border border-white/20"}`}
              >
                <Users size={16} /> Manager
                {totalAlerts > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow">{totalAlerts}</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {view === "calendar" && (
          <CalendarView
            months={months}
            shiftMonths={shiftMonths}
            requests={requests}
            members={members}
            settings={settings}
            labels={labels}
            lockedSet={lockedSet}
            onDayClick={(d) => setSelectedDay(d)}
          />
        )}

        {view === "manager" && (
          <ManagerView
            members={members}
            updateMembers={updateMembers}
            requests={requests}
            updateRequests={updateRequests}
            labels={labels}
            updateLabels={updateLabels}
            lockedRanges={lockedRanges}
            updateLockedRanges={updateLockedRanges}
            settings={settings}
            updateSettings={updateSettings}
            authed={managerAuthed}
            setAuthed={setManagerAuthed}
            pwInput={pwInput}
            setPwInput={setPwInput}
            pwError={pwError}
            setPwError={setPwError}
            alUsed={alUsed}
            currentYear={currentYear}
            pendingDeletions={pendingDeletions}
            pendingApprovals={pendingApprovals}
          />
        )}
      </div>

      {selectedDay && (
        <DayModal
          dateStr={selectedDay}
          requests={requests}
          members={members}
          settings={settings}
          updateRequests={updateRequests}
          updateMembers={updateMembers}
          lockedSet={lockedSet}
          lockedRanges={lockedRanges}
          onClose={() => { setSelectedDay(null); setSelectedMemberId(null); }}
          onSelectMember={(id) => setSelectedMemberId(id)}
          selectedMemberId={selectedMemberId}
          alUsed={alUsed}
          allRequests={requests}
          currentYear={currentYear}
          onRequestLeave={openRequestForDate}
        />
      )}

      {showRequestModal && (
        <RequestModal
          members={members}
          requests={requests}
          settings={settings}
          lockedSet={lockedSet}
          onClose={() => { setShowRequestModal(false); setRequestDefaultDate(null); }}
          onSubmit={(newEntries) => {
            const next = [...requests, ...newEntries];
            updateRequests(next);
            setShowRequestModal(false);
            setRequestDefaultDate(null);
          }}
          defaultDate={requestDefaultDate}
        />
      )}

      {view === "calendar" && (
        <button
          onClick={() => { setRequestDefaultDate(selectedDay); setShowRequestModal(true); }}
          className="fixed bottom-5 right-5 bg-gradient-to-r from-emerald-700 to-green-800 hover:brightness-110 text-white rounded-full shadow-lg px-5 py-3 font-semibold text-sm transition flex items-center gap-2"
        >
          <Plus size={18} /> Request Leave
        </button>
      )}
    </div>
  );
}

// ===================== Calendar =====================
function CalendarView({ months, shiftMonths, requests, members, settings, labels, lockedSet, onDayClick }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftMonths(-1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition"><ChevronLeft size={16} /> Prev</button>
          <button onClick={() => shiftMonths(1)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-sm font-medium text-slate-600 shadow-sm transition">Next <ChevronRight size={16} /></button>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-200 inline-block border border-slate-300"></span> locked for requests</span>
          <span className="flex items-center gap-1"><Clock size={12} className="text-amber-500" /> pending manager approval</span>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {months.map((m) => (
          <MonthGrid
            key={`${m.year}-${m.month}`}
            year={m.year}
            month={m.month}
            requests={requests}
            members={members}
            settings={settings}
            labels={labels}
            lockedSet={lockedSet}
            onDayClick={onDayClick}
          />
        ))}
      </div>

      <div className="mt-5 bg-white rounded-xl border border-slate-200 shadow-sm p-3">
        <div className="text-xs font-semibold text-slate-500 mb-2">Leave type legend</div>
        <div className="flex flex-wrap gap-2">
          {LEAVE_KEYS.map((k) => (
            <div key={k} className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-100 rounded-full px-2.5 py-1">
              <span className={`w-2.5 h-2.5 rounded-full ${LEAVE_TYPES[k].color}`}></span>
              <span className="text-slate-600 font-medium">{k}</span>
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
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 font-semibold text-sm text-slate-700 flex items-center gap-1.5">
        {MONTH_NAMES[month]} {year} {monthLocked && <Lock size={12} className="text-slate-400" />}
      </div>
      <div className="grid grid-cols-7 text-[10px] sm:text-xs text-slate-400 border-b border-slate-100">
        {DAY_NAMES.map((d) => <div key={d} className="text-center py-1 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {weeks.flat().map((date, idx) => {
          const dateStr = toDateStr(date);
          const inMonth = date.getMonth() === month;
          const allDayRequests = requests.filter((r) => r.date === dateStr);
          const approvedRequests = allDayRequests.filter(isApproved);
          const pendingCount = allDayRequests.length - approvedRequests.length;
          const used = approvedRequests.length;
          const max = settings.maxSlotsPerDay;
          const isToday = dateStr === today;
          const dayLabels = labels.filter((l) => l.date === dateStr);
          const cellLocked = isDateLocked(dateStr, lockedSet);
          return (
            <button
              key={idx}
              onClick={() => onDayClick(dateStr)}
              className={`text-left border-b border-r border-slate-100 p-1.5 min-h-[90px] sm:min-h-[110px] flex flex-col gap-0.5 hover:bg-emerald-50 transition ${!inMonth ? "bg-slate-50 text-slate-300" : cellLocked ? "bg-slate-100" : "bg-white"
                } ${isToday ? "ring-1 ring-inset ring-emerald-300" : ""}`}
            >
              <div className="flex items-center justify-between">
                <div className={`text-[11px] sm:text-xs font-medium ${isToday ? "inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-700 text-white" : !inMonth ? "text-slate-300" : cellLocked ? "text-slate-400" : "text-slate-600"}`}>
                  {date.getDate()}
                </div>
                <div className="flex items-center gap-1">
                  {pendingCount > 0 && <Clock size={11} className="text-amber-500" />}
                  {cellLocked && inMonth && <Lock size={11} className="text-slate-400" />}
                </div>
              </div>
              {dayLabels.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {dayLabels.map((l) => (
                    <div key={l.id} className="text-[9px] sm:text-[10px] px-1 rounded truncate font-medium text-white" style={{ backgroundColor: LABEL_COLOR }}>{l.text}</div>
                  ))}
                </div>
              )}
              <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                {approvedRequests.slice(0, 4).map((r) => {
                  const member = members.find((m) => m.id === r.memberId);
                  const name = member ? member.name : "?";
                  return (
                    <div key={r.id} className={`text-[10px] sm:text-xs px-1.5 py-0.5 rounded text-white truncate font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>
                      {name} {r.type}
                    </div>
                  );
                })}
                {approvedRequests.length > 4 && (
                  <div className="text-[10px] sm:text-xs text-slate-400">+{approvedRequests.length - 4} more</div>
                )}
              </div>
              {inMonth && (
                <div className={`text-[10px] sm:text-xs mt-auto font-medium ${used >= max ? "text-red-500" : "text-slate-400"}`}>
                  {used}/{max} slots{used >= max ? " full" : ""}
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
  const hasPasscode = !!member.passcode;
  const [mode, setMode] = useState(hasPasscode ? "verify" : "setup");
  const [current, setCurrent] = useState("");
  const [pass1, setPass1] = useState("");
  const [pass2, setPass2] = useState("");
  const [error, setError] = useState("");

  const validFormat = (v) => /^\d{4,8}$/.test(v);

  function savePasscode(newCode) {
    updateMembers(members.map((m) => (m.id === member.id ? { ...m, passcode: newCode } : m)));
  }

  function handleVerify() {
    if (current === member.passcode) { setError(""); onVerified(); }
    else setError("Incorrect passcode.");
  }

  function handleSetup() {
    if (!validFormat(pass1)) { setError("Passcode must be 4–8 digits."); return; }
    if (pass1 !== pass2) { setError("Passcodes do not match."); return; }
    savePasscode(pass1);
    setError("");
    onVerified();
  }

  function handleChange() {
    if (current !== member.passcode) { setError("Current passcode is incorrect."); return; }
    if (!validFormat(pass1)) { setError("New passcode must be 4–8 digits."); return; }
    if (pass1 !== pass2) { setError("New passcodes do not match."); return; }
    savePasscode(pass1);
    setError("");
    onVerified();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60]" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Key size={16} className="text-emerald-600" /> {member.name}'s Passcode</div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-3">
          {mode === "verify" && (
            <>
              <label className="text-xs font-medium text-slate-500">Enter your passcode</label>
              <input
                type="password" inputMode="numeric" maxLength={8}
                value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ""))}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
                placeholder="4-8 digits"
              />
              {error && <div className="text-sm text-red-600">{error}</div>}
              <button onClick={handleVerify} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm">Unlock</button>
              <button onClick={() => { setMode("change"); setError(""); setPass1(""); setPass2(""); }} className="w-full text-xs text-emerald-700 mt-1">Change my passcode</button>
            </>
          )}
          {mode === "setup" && (
            <>
              <p className="text-xs text-slate-500">You don't have a passcode yet. Set one (4–8 digits) to protect edits to your leave requests.</p>
              <label className="text-xs font-medium text-slate-500">New passcode</label>
              <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={(e) => setPass1(e.target.value.replace(/\D/g, ""))} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" placeholder="4-8 digits" />
              <label className="text-xs font-medium text-slate-500">Confirm passcode</label>
              <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={(e) => setPass2(e.target.value.replace(/\D/g, ""))} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" placeholder="4-8 digits" />
              {error && <div className="text-sm text-red-600">{error}</div>}
              <button onClick={handleSetup} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm">Set passcode & continue</button>
            </>
          )}
          {mode === "change" && (
            <>
              <label className="text-xs font-medium text-slate-500">Current passcode</label>
              <input type="password" inputMode="numeric" maxLength={8} value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ""))} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
              <label className="text-xs font-medium text-slate-500">New passcode (4-8 digits)</label>
              <input type="password" inputMode="numeric" maxLength={8} value={pass1} onChange={(e) => setPass1(e.target.value.replace(/\D/g, ""))} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
              <label className="text-xs font-medium text-slate-500">Confirm new passcode</label>
              <input type="password" inputMode="numeric" maxLength={8} value={pass2} onChange={(e) => setPass2(e.target.value.replace(/\D/g, ""))} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
              {error && <div className="text-sm text-red-600">{error}</div>}
              <button onClick={handleChange} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm">Save & continue</button>
              <button onClick={() => { setMode("verify"); setError(""); }} className="w-full text-xs text-slate-400 mt-1">Back</button>
            </>
          )}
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
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Pencil size={16} className="text-emerald-600" /> Edit Leave — {request.date}</div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-500">Leave type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400">
              {LEAVE_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
          </div>
          <button
            onClick={() => onSave({ ...request, type, reason: reason.trim() })}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm"
          >Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ===================== Day Modal =====================
function DayModal({ dateStr, requests, members, settings, updateRequests, updateMembers, lockedSet, lockedRanges, onClose, onSelectMember, selectedMemberId, alUsed, allRequests, currentYear, onRequestLeave }) {
  const dayRequests = requests.filter((r) => r.date === dateStr);
  const approvedCount = dayRequests.filter(isApproved).length;
  const date = parseDateStr(dateStr);
  const niceDate = `${DAY_NAMES[(date.getDay() + 6) % 7]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  const selectedMember = selectedMemberId ? members.find((m) => m.id === selectedMemberId) : null;
  const locked = isDateLocked(dateStr, lockedSet);
  const manuallyLocked = !isMonthLocked(date.getFullYear(), date.getMonth()) && lockedSet.has(dateStr);
  const lockReason = manuallyLocked ? (lockedRanges.find((r) => parseDateStr(r.end) >= date && parseDateStr(r.start) <= date)?.label) : null;

  const [passcodeFor, setPasscodeFor] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);

  function handleSaveEdit(updated) {
    updateRequests(allRequests.map((r) => (r.id === updated.id ? updated : r)));
    setEditingRequest(null);
  }

  function toggleDeletionFlag(r) {
    updateRequests(allRequests.map((x) => (x.id === r.id ? { ...x, deletionRequested: !x.deletionRequested } : x)));
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
          <div>
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <CalendarDays size={16} className="text-emerald-600" /> {niceDate} {locked && <Lock size={14} className="text-slate-400" />}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">{approvedCount}/{settings.maxSlotsPerDay} slots used</div>
            {manuallyLocked && <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><ShieldAlert size={12} /> Locked by manager{lockReason ? `: ${lockReason}` : ""}</div>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition"><X size={20} /></button>
        </div>

        {!selectedMember ? (
          <div className="p-4">
            <button
              onClick={() => onRequestLeave(dateStr)}
              disabled={locked}
              className="w-full mb-3 flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-700 to-green-800 hover:brightness-110 disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 text-white rounded-xl py-2 text-sm font-semibold transition shadow-sm"
            >
              <Plus size={16} /> Request Leave for this day
            </button>
            {dayRequests.length === 0 ? (
              <div className="text-sm text-slate-400 text-center py-6">No leave planned for this day.</div>
            ) : (
              <div className="space-y-2">
                {dayRequests.map((r) => {
                  const member = members.find((m) => m.id === r.memberId);
                  const pending = r.status === "pending";
                  return (
                    <div key={r.id} className={`w-full flex flex-col p-2.5 rounded-xl border transition ${pending ? "border-amber-200 border-dashed bg-amber-50" : "border-slate-100 hover:border-slate-200"}`}>
                      <button onClick={() => onSelectMember(r.memberId)} className="flex items-center justify-between text-left">
                        <span className="font-medium text-slate-700 flex items-center gap-1">{member ? member.name : "Unknown"}{member?.isKeyholder && <Key size={12} className="text-amber-500" />}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
                      </button>
                      {pending && <div className="text-xs text-amber-600 mt-1 flex items-center gap-1"><Clock size={12} /> Pending manager approval — not yet on calendar count</div>}
                      {r.reason && <div className="text-xs text-slate-400 mt-1">"{r.reason}"</div>}
                      <div className="flex items-center gap-2 mt-2">
                        {locked ? (
                          <span className="text-xs text-slate-400 flex items-center gap-1"><Lock size={12} /> Locked — contact manager to change</span>
                        ) : (
                          <>
                            <button onClick={() => setPasscodeFor(r)} className="text-xs px-2 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center gap-1"><Pencil size={12} /> Edit</button>
                            {r.deletionRequested ? (
                              <ConfirmButton
                                label="Deletion pending — cancel?"
                                confirmLabel="Yes, cancel"
                                className="text-xs px-2 py-1 rounded-lg border border-amber-300 text-amber-600 bg-amber-50 transition"
                                onConfirm={() => toggleDeletionFlag(r)}
                              />
                            ) : (
                              <ConfirmButton
                                label="Request deletion"
                                confirmLabel="Yes, flag for manager"
                                className="text-xs px-2 py-1 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition"
                                onConfirm={() => toggleDeletionFlag(r)}
                              />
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
            <button onClick={() => onSelectMember(null)} className="text-xs text-emerald-700 mb-3 flex items-center gap-1"><ChevronLeft size={14} /> Back to day list</button>
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">{selectedMember.name}{selectedMember.isKeyholder && <Key size={14} className="text-amber-500" />}</div>
            <div className="text-sm text-slate-500 mb-3 bg-slate-50 rounded-lg p-2.5">
              AL balance for {currentYear}: <span className="font-semibold text-slate-700">{Math.max(selectedMember.alBalance - alUsed(selectedMember.id, currentYear), 0)}</span> remaining
              <span className="text-slate-400"> ({alUsed(selectedMember.id, currentYear)} used of {selectedMember.alBalance})</span>
            </div>
            <div className="text-xs font-semibold text-slate-500 mb-1">All leave requests this year</div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {allRequests
                .filter((r) => r.memberId === selectedMember.id && r.date.startsWith(String(currentYear)))
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1 gap-2">
                    <span className="text-slate-600 whitespace-nowrap">{r.date}</span>
                    {r.status === "pending" && <Clock size={12} className="text-amber-500" />}
                    {r.reason && <span className="text-xs text-slate-400 truncate flex-1 text-right">{r.reason}</span>}
                    {r.deletionRequested && <Trash2 size={12} className="text-amber-500" />}
                    <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
                  </div>
                ))}
              {allRequests.filter((r) => r.memberId === selectedMember.id && r.date.startsWith(String(currentYear))).length === 0 && (
                <div className="text-sm text-slate-400 text-center py-4">No leave requests on record.</div>
              )}
            </div>
          </div>
        )}
      </div>

      {passcodeFor && (
        <PasscodeModal
          member={members.find((m) => m.id === passcodeFor.memberId)}
          members={members}
          updateMembers={updateMembers}
          onClose={() => setPasscodeFor(null)}
          onVerified={() => { setEditingRequest(passcodeFor); setPasscodeFor(null); }}
        />
      )}

      {editingRequest && (
        <EditRequestModal
          request={editingRequest}
          onClose={() => setEditingRequest(null)}
          onSave={handleSaveEdit}
        />
      )}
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

  const range = parseDateStr(end) >= parseDateStr(start) ? dateRangeArr(start, end) : [];

  function getType(d) { return dayTypes[d] || bulkType; }
  function setDayType(d, t) { setDayTypes((prev) => ({ ...prev, [d]: t })); }
  function applyBulkToAll() {
    const next = {};
    range.forEach((d) => { next[d] = bulkType; });
    setDayTypes(next);
  }

  function buildFinal(entries) {
    return entries.map((e) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      memberId,
      date: e.date,
      type: e.type,
      reason: e.reason,
      deletionRequested: false,
      status: e.status,
    }));
  }

  function handleSubmit() {
    setError("");
    if (!memberId) { setError("Please select a team member."); return; }
    if (range.length === 0) { setError("End date must be on or after start date."); return; }

    const lockedDates = range.filter((d) => isDateLocked(d, lockedSet));
    if (lockedDates.length) {
      setError(`These dates are locked and cannot be requested: ${lockedDates.join(", ")}. This is either because the month has auto-locked (after the ${LOCK_DAY}th of the prior month) or the manager has locked these specific dates.`);
      return;
    }

    const entries = range.map((d) => ({ date: d, type: getType(d), reason: reason.trim() }));

    const existingDates = new Set(requests.filter((r) => r.memberId === memberId).map((r) => r.date));
    const dupes = entries.filter((e) => existingDates.has(e.date)).map((e) => e.date);
    if (dupes.length) {
      setError(`This member already has a leave entry on: ${dupes.join(", ")}. Remove it first via the Manager page if you want to replace it.`);
      return;
    }

    const byWeek = {};
    entries.forEach((e) => {
      const key = toDateStr(mondayOf(parseDateStr(e.date)));
      (byWeek[key] = byWeek[key] || []).push(e);
    });
    for (const [weekKey, days] of Object.entries(byWeek)) {
      if (days.length >= 5) {
        const offCount = days.filter((d) => d.type === "OFF").length;
        if (offCount < 2) {
          setError(`The week of ${weekKey} has ${days.length} days requested but only ${offCount} marked as OFF. Please set at least 2 days that week to "OFF".`);
          return;
        }
      }
    }

    const member = members.find((m) => m.id === memberId);
    if (member?.isKeyholder) {
      const newDates = entries.map((e) => e.date);
      const otherKeyholders = members.filter((m) => m.id !== memberId && m.isKeyholder);
      for (const kh of otherKeyholders) {
        const khDates = new Set(requests.filter((r) => r.memberId === kh.id && isApproved(r)).map((r) => r.date));
        const overlap = newDates.filter((d) => khDates.has(d));
        if (overlap.length >= 2) {
          setError(`Keyholder conflict: ${kh.name} is already on leave for ${overlap.length} of these days (${overlap.join(", ")}). Two keyholders cannot be away for 2 or more overlapping days.`);
          return;
        }
      }
    }

    const finalEntries = entries.map((e) => {
      const approvedCount = requests.filter((r) => r.date === e.date && isApproved(r)).length;
      return { ...e, status: approvedCount >= settings.maxSlotsPerDay ? "pending" : "approved" };
    });

    const pendingDates = finalEntries.filter((e) => e.status === "pending").map((e) => e.date);
    if (pendingDates.length > 0) {
      setPendingEntries(finalEntries);
      setStep(2);
      return;
    }

    onSubmit(buildFinal(finalEntries));
  }

  function handleConfirmSubmit() {
    onSubmit(buildFinal(pendingEntries));
  }

  if (step === 2 && pendingEntries) {
    const pendingDates = pendingEntries.filter((e) => e.status === "pending").map((e) => e.date);
    const approvedDates = pendingEntries.filter((e) => e.status === "approved").map((e) => e.date);
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
            <div className="font-semibold text-slate-800 flex items-center gap-2"><Clock size={16} className="text-amber-500" /> Manager Approval Needed</div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition"><X size={20} /></button>
          </div>
          <div className="p-4 space-y-3">
            <div className="text-sm text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
              The following date{pendingDates.length > 1 ? "s" : ""} already {pendingDates.length > 1 ? "have" : "has"} the maximum of {settings.maxSlotsPerDay} approved request{settings.maxSlotsPerDay === 1 ? "" : "s"}:
              <div className="font-medium mt-1">{pendingDates.join(", ")}</div>
              <div className="mt-2">These will be submitted as <span className="font-semibold">pending</span> and won't appear on the calendar until a manager approves them.</div>
            </div>
            {approvedDates.length > 0 && (
              <div className="text-sm text-slate-600 bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                <div>The rest of your request ({approvedDates.join(", ")}) will be approved immediately and appear on the calendar right away.</div>
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 border border-slate-200 rounded-lg py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">Back</button>
              <button onClick={handleConfirmSubmit} className="flex-1 bg-gradient-to-r from-emerald-700 to-green-800 hover:brightness-110 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm">Confirm & Submit</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
          <div className="font-semibold text-slate-800 flex items-center gap-2"><Plus size={16} className="text-emerald-600" /> New Leave Request</div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition"><X size={20} /></button>
        </div>

        <div className="p-4 space-y-3">
          {members.length === 0 && (
            <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">
              No team members yet. Add team members in the Manager page first.
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-slate-500">Team member</label>
            <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400">
              <option value="">Select</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}{m.isKeyholder ? " (Keyholder)" : ""}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-slate-500">Start date</label>
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">End date</label>
              <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
            </div>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="text-xs font-medium text-slate-500">Default leave type</label>
              <select value={bulkType} onChange={(e) => setBulkType(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400">
                {LEAVE_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <button onClick={applyBulkToAll} className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">Apply to all days</button>
          </div>

          {range.length > 0 && (
            <div>
              <label className="text-xs font-medium text-slate-500">Per-day leave type (adjust as needed)</label>
              <div className="mt-1 border border-slate-200 rounded-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                {range.map((d) => {
                  const date = parseDateStr(d);
                  const dLocked = isDateLocked(d, lockedSet);
                  const approvedCount = requests.filter((r) => r.date === d && isApproved(r)).length;
                  const willBePending = !dLocked && approvedCount >= settings.maxSlotsPerDay;
                  return (
                    <div key={d} className={`flex items-center justify-between px-3 py-1.5 ${dLocked ? "bg-slate-100" : willBePending ? "bg-amber-50" : ""}`}>
                      <span className="text-sm text-slate-600 flex items-center gap-1">
                        {DAY_NAMES[(date.getDay() + 6) % 7]}, {d}
                        {dLocked && <Lock size={12} className="text-slate-400" />}
                        {willBePending && <Clock size={12} className="text-amber-500" />}
                      </span>
                      <select
                        value={getType(d)}
                        onChange={(e) => setDayType(d, e.target.value)}
                        className="border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
                      >
                        {LEAVE_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-1">If a Mon–Sun week has 5 or more days in this request, at least 2 of them must be set to "OFF". Grey = locked (cannot submit). Amber = full — will need manager approval.</p>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-500">Reason (optional)</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="e.g. family trip, medical appointment…"
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
            />
          </div>

          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">{error}</div>}

          <button onClick={handleSubmit} disabled={members.length === 0} className="w-full bg-gradient-to-r from-emerald-700 to-green-800 hover:brightness-110 disabled:bg-slate-300 disabled:bg-none text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm">
            Submit Request
          </button>
        </div>
      </div>
    </div>
  );
}

// ===================== Manager View =====================
const MANAGER_TABS = [
  { id: "reports", label: "Reports & Alerts", icon: FileSpreadsheet },
  { id: "team", label: "Team Members", icon: Users },
  { id: "labels", label: "Calendar Labels", icon: Tag },
  { id: "locked", label: "Locked Dates", icon: Lock },
  { id: "settings", label: "Settings", icon: SettingsIcon },
  { id: "log", label: "All Requests", icon: ClipboardList },
];

function ManagerView({ members, updateMembers, requests, updateRequests, labels, updateLabels, lockedRanges, updateLockedRanges, settings, updateSettings, authed, setAuthed, pwInput, setPwInput, pwError, setPwError, alUsed, currentYear, pendingDeletions, pendingApprovals }) {
  const [tab, setTab] = useState("reports");
  const totalAlerts = pendingDeletions + pendingApprovals;

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mt-10">
        <div className="flex items-center gap-2 mb-3">
          <div className="bg-emerald-50 rounded-lg p-2"><Lock size={18} className="text-emerald-700" /></div>
          <div className="font-semibold text-slate-800">Manager Login</div>
        </div>
        <input
          type="password"
          value={pwInput}
          onChange={(e) => setPwInput(e.target.value)}
          placeholder="Enter manager password"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (pwInput === settings.managerPassword) { setAuthed(true); setPwError(""); }
              else setPwError("Incorrect password.");
            }
          }}
        />
        {pwError && <div className="text-sm text-red-600 mb-2">{pwError}</div>}
        <button
          onClick={() => {
            if (pwInput === settings.managerPassword) { setAuthed(true); setPwError(""); }
            else setPwError("Incorrect password.");
          }}
          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg py-2 text-sm font-semibold transition shadow-sm"
        >Log in</button>
        <div className="text-xs text-slate-400 mt-3">Default password: manager123 (change it below after logging in).</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {MANAGER_TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative whitespace-nowrap flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition ${tab === t.id ? "bg-emerald-700 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}`}
              >
                <Icon size={14} />
                {t.label}
                {t.id === "reports" && totalAlerts > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center shadow">{totalAlerts}</span>
                )}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => { setAuthed(false); setPwInput(""); setPwError(""); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-red-500 transition"
        >
          <LogOut size={14} /> Log Out
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 min-h-[300px]">
        {tab === "reports" && (
          <ReportsPanel members={members} requests={requests} updateRequests={updateRequests} settings={settings} />
        )}
        {tab === "team" && (
          <TeamPanel members={members} updateMembers={updateMembers} requests={requests} updateRequests={updateRequests} alUsed={alUsed} currentYear={currentYear} />
        )}
        {tab === "labels" && (
          <LabelsPanel labels={labels} updateLabels={updateLabels} />
        )}
        {tab === "locked" && (
          <LockedDatesPanel lockedRanges={lockedRanges} updateLockedRanges={updateLockedRanges} />
        )}
        {tab === "settings" && (
          <SettingsPanel settings={settings} updateSettings={updateSettings} />
        )}
        {tab === "log" && (
          <LogPanel members={members} requests={requests} updateRequests={updateRequests} currentYear={currentYear} />
        )}
      </div>
    </div>
  );
}

// ---------- Reports & Alerts ----------
function ReportsPanel({ members, requests, updateRequests, settings }) {
  const today = new Date();
  const reportMonthOptions = [0, 1, 2].map((offset) => {
    let m = today.getMonth() + offset, y = today.getFullYear();
    while (m > 11) { m -= 12; y += 1; }
    return { year: y, month: m, label: `${MONTH_NAMES[m]} ${y}` };
  });
  const defaultReportIndex = 1;
  const [reportIdx, setReportIdx] = useState(defaultReportIndex);
  const reportMonth = reportMonthOptions[reportIdx];

  const reportDueDay = REPORT_DAY;
  const daysUntilDue = reportDueDay - today.getDate();
  let dueStatus, dueColor, dueBg;
  if (daysUntilDue > 0) { dueStatus = `Due in ${daysUntilDue} day${daysUntilDue === 1 ? "" : "s"} (by the ${reportDueDay}th)`; dueColor = "text-slate-600"; dueBg = "bg-slate-50 border-slate-100"; }
  else if (daysUntilDue === 0) { dueStatus = `Due today (the ${reportDueDay}th)`; dueColor = "text-amber-700"; dueBg = "bg-amber-50 border-amber-100"; }
  else { dueStatus = `Overdue by ${-daysUntilDue} day${-daysUntilDue === 1 ? "" : "s"}`; dueColor = "text-red-700"; dueBg = "bg-red-50 border-red-100"; }

  const pendingDeletionRequests = requests.filter((r) => r.deletionRequested);
  const pendingApprovalRequests = requests.filter((r) => r.status === "pending");

  const [selectedApprovals, setSelectedApprovals] = useState(new Set());
  const [selectedDeletions, setSelectedDeletions] = useState(new Set());

  function toggle(setFn, id) {
    setFn((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function approveSelected() {
    updateRequests(requests.map((r) => (selectedApprovals.has(r.id) ? { ...r, status: "approved" } : r)));
    setSelectedApprovals(new Set());
  }
  function rejectSelected() {
    updateRequests(requests.filter((r) => !selectedApprovals.has(r.id)));
    setSelectedApprovals(new Set());
  }
  function approveAll() {
    updateRequests(requests.map((r) => (r.status === "pending" ? { ...r, status: "approved" } : r)));
    setSelectedApprovals(new Set());
  }

  function deleteSelected() {
    updateRequests(requests.filter((r) => !selectedDeletions.has(r.id)));
    setSelectedDeletions(new Set());
  }
  function keepSelected() {
    updateRequests(requests.map((r) => (selectedDeletions.has(r.id) ? { ...r, deletionRequested: false } : r)));
    setSelectedDeletions(new Set());
  }
  function deleteAll() {
    updateRequests(requests.filter((r) => !r.deletionRequested));
    setSelectedDeletions(new Set());
  }

  const monthStr = `${reportMonth.year}-${pad(reportMonth.month + 1)}`;
  const monthRequests = requests.filter((r) => r.date.startsWith(monthStr)).sort((a, b) => a.date.localeCompare(b.date));

  function exportToExcel() {
    const rows = monthRequests.map((r) => {
      const m = members.find((mm) => mm.id === r.memberId);
      return {
        Date: r.date,
        Member: m ? m.name : "Unknown",
        Type: r.type,
        Reason: r.reason || "",
        Status: r.status === "pending" ? "Pending approval" : "Approved",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Date: "", Member: "", Type: "", Reason: "", Status: "" }]);
    ws["!cols"] = [{ wch: 12 }, { wch: 20 }, { wch: 8 }, { wch: 30 }, { wch: 16 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leave-report-${reportMonth.year}-${pad(reportMonth.month + 1)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {pendingApprovalRequests.length > 0 && (
        <div className="border border-amber-200 bg-amber-50 rounded-xl p-3">
          <div className="font-semibold text-amber-700 mb-2 flex items-center gap-1.5"><Clock size={16} /> Pending Leave Approvals ({pendingApprovalRequests.length})</div>
          <p className="text-xs text-amber-600 mb-2">These requests were made after the day's {settings.maxSlotsPerDay} approved-slot limit was reached. Approve to add them to the calendar (this will exceed the normal slot limit for that day), or reject to remove the request.</p>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button onClick={approveSelected} disabled={selectedApprovals.size === 0} className={`text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-2 py-1 transition shadow-sm flex items-center gap-1 ${selectedApprovals.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}><CheckCircle2 size={12} /> Approve Selected ({selectedApprovals.size})</button>
            <ConfirmButton
              label={`Reject Selected (${selectedApprovals.size})`}
              confirmLabel="Yes, reject selected"
              disabled={selectedApprovals.size === 0}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-50 transition"
              onConfirm={rejectSelected}
            />
            <button onClick={approveAll} className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-2 py-1 transition shadow-sm flex items-center gap-1"><CheckCircle2 size={12} /> Approve All</button>
          </div>
          <div className="space-y-2">
            {pendingApprovalRequests.map((r) => {
              const m = members.find((mm) => mm.id === r.memberId);
              const approvedCountThatDay = requests.filter((x) => x.date === r.date && isApproved(x)).length;
              return (
                <div key={r.id} className="flex items-center justify-between gap-2 border border-amber-100 bg-white rounded-lg p-2 text-sm">
                  <input type="checkbox" checked={selectedApprovals.has(r.id)} onChange={() => toggle(setSelectedApprovals, r.id)} className="accent-emerald-700" />
                  <div className="flex-1">
                    <div className="font-medium text-slate-700">{m ? m.name : "Unknown"} — {r.date} <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ml-1 ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span></div>
                    {r.reason && <div className="text-xs text-slate-400">"{r.reason}"</div>}
                    <div className="text-xs text-slate-400 mt-0.5">Currently {approvedCountThatDay}/{settings.maxSlotsPerDay} approved on this day</div>
                  </div>
                  <button onClick={() => updateRequests(requests.map((x) => (x.id === r.id ? { ...x, status: "approved" } : x)))} className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-2 py-1 transition shadow-sm flex items-center gap-1"><CheckCircle2 size={12} /> Approve</button>
                  <ConfirmButton
                    label="Reject"
                    confirmLabel="Yes, reject"
                    className="text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-50 transition"
                    onConfirm={() => updateRequests(requests.filter((x) => x.id !== r.id))}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pendingDeletionRequests.length > 0 && (
        <div className="border border-amber-200 bg-amber-50 rounded-xl p-3">
          <div className="font-semibold text-amber-700 mb-2 flex items-center gap-1.5"><AlertTriangle size={16} /> Pending Deletion Requests ({pendingDeletionRequests.length})</div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <ConfirmButton
              label={`Delete Selected (${selectedDeletions.size})`}
              confirmLabel="Yes, delete selected"
              disabled={selectedDeletions.size === 0}
              className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-2 py-1 transition shadow-sm"
              onConfirm={deleteSelected}
            />
            <button onClick={keepSelected} disabled={selectedDeletions.size === 0} className={`text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-50 transition ${selectedDeletions.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}>Keep Selected ({selectedDeletions.size})</button>
            <ConfirmButton
              label="Delete All"
              confirmLabel="Yes, delete all pending"
              className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-2 py-1 transition shadow-sm"
              onConfirm={deleteAll}
            />
          </div>
          <div className="space-y-2">
            {pendingDeletionRequests.map((r) => {
              const m = members.find((mm) => mm.id === r.memberId);
              return (
                <div key={r.id} className="flex items-center justify-between gap-2 border border-amber-100 bg-white rounded-lg p-2 text-sm">
                  <input type="checkbox" checked={selectedDeletions.has(r.id)} onChange={() => toggle(setSelectedDeletions, r.id)} className="accent-emerald-700" />
                  <div className="flex-1">
                    <div className="font-medium text-slate-700">{m ? m.name : "Unknown"} — {r.date} <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ml-1 ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span></div>
                    {r.reason && <div className="text-xs text-slate-400">"{r.reason}"</div>}
                  </div>
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Yes, delete"
                    className="text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg px-2 py-1 transition shadow-sm"
                    onConfirm={() => updateRequests(requests.filter((x) => x.id !== r.id))}
                  />
                  <button onClick={() => updateRequests(requests.map((x) => (x.id === r.id ? { ...x, deletionRequested: false } : x)))} className="text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-50 transition">Keep</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5"><FileSpreadsheet size={16} className="text-emerald-600" /> Monthly Report</div>
          <select value={reportIdx} onChange={(e) => setReportIdx(Number(e.target.value))} className="border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400">
            {reportMonthOptions.map((m, i) => <option key={i} value={i}>{m.label}</option>)}
          </select>
        </div>
        <div className={`text-sm mb-3 rounded-lg border px-3 py-2 ${dueColor} ${dueBg}`}>Report for {reportMonthOptions[defaultReportIndex].label}: {dueStatus}.</div>
        <div className="flex justify-end mb-2">
          <button onClick={exportToExcel} className="text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg px-3 py-1.5 font-medium transition shadow-sm flex items-center gap-1.5">
            <Download size={14} /> Export {reportMonth.label} to Excel
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto border border-slate-100 rounded-xl">
          {monthRequests.length === 0 ? (
            <div className="text-sm text-slate-400 text-center py-3">No requests yet for {reportMonth.label}.</div>
          ) : (
            <div className="space-y-1 p-2">
              {monthRequests.map((r) => {
                const m = members.find((mm) => mm.id === r.memberId);
                return (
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
function TeamPanel({ members, updateMembers, requests, updateRequests, alUsed, currentYear }) {
  const [newName, setNewName] = useState("");
  const [newAl, setNewAl] = useState(14);

  function addMember() {
    if (!newName.trim()) return;
    const m = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: newName.trim(), alBalance: Number(newAl) || 0, isKeyholder: false, passcode: null };
    updateMembers([...members, m]);
    setNewName("");
    setNewAl(14);
  }

  function updateAlBalance(id, val) {
    updateMembers(members.map((m) => (m.id === id ? { ...m, alBalance: Number(val) || 0 } : m)));
  }

  function toggleKeyholder(id) {
    updateMembers(members.map((m) => (m.id === id ? { ...m, isKeyholder: !m.isKeyholder } : m)));
  }

  function resetPasscode(id) {
    updateMembers(members.map((m) => (m.id === id ? { ...m, passcode: null } : m)));
  }

  function removeMember(id) {
    updateMembers(members.filter((m) => m.id !== id));
    updateRequests(requests.filter((r) => r.memberId !== id));
  }

  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Users size={16} className="text-emerald-600" /> Team Members & AL Balance ({currentYear})</div>
      <div className="space-y-2">
        {members.map((m) => {
          const used = alUsed(m.id, currentYear);
          return (
            <div key={m.id} className="flex items-center gap-2 border border-slate-100 rounded-xl p-2 flex-wrap hover:border-slate-200 transition">
              <div className="flex-1 font-medium text-slate-700 text-sm min-w-[100px]">{m.name}</div>
              <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                <input type="checkbox" checked={!!m.isKeyholder} onChange={() => toggleKeyholder(m.id)} className="accent-emerald-700" />
                <Key size={12} className={m.isKeyholder ? "text-amber-500" : "text-slate-300"} /> Keyholder
              </label>
              <div className="text-xs text-slate-500">Used: {used}</div>
              <input
                type="number"
                value={m.alBalance}
                onChange={(e) => updateAlBalance(m.id, e.target.value)}
                className="w-20 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
              />
              <div className="text-xs text-slate-500 w-24 text-right">{Math.max(m.alBalance - used, 0)} left</div>
              <span className={`text-xs flex items-center gap-1 ${m.passcode ? "text-green-600" : "text-slate-400"}`}>
                {m.passcode ? <Lock size={12} /> : <Unlock size={12} />} {m.passcode ? "set" : "none"}
              </span>
              {m.passcode && (
                <ConfirmButton
                  label="Reset passcode"
                  confirmLabel="Yes, reset"
                  className="text-xs px-2 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                  onConfirm={() => resetPasscode(m.id)}
                />
              )}
              <ConfirmButton
                label="Remove"
                confirmLabel="Yes, remove (also deletes their leave records)"
                className="text-red-500 hover:text-red-700 text-xs px-2 transition"
                onConfirm={() => removeMember(m.id)}
              />
            </div>
          );
        })}
        {members.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No team members yet.</div>}
      </div>

      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New team member name"
          className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
        />
        <input
          type="number"
          value={newAl}
          onChange={(e) => setNewAl(e.target.value)}
          className="w-24 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
          title="Annual AL balance"
        />
        <button onClick={addMember} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold transition shadow-sm flex items-center gap-1"><Plus size={14} /> Add</button>
      </div>
      <p className="text-xs text-slate-400 mt-2 flex items-start gap-1"><Key size={12} className="mt-0.5 shrink-0" /> Keyholders cannot have 2 or more overlapping leave days with another keyholder — checked automatically on request.</p>
      <p className="text-xs text-slate-400 mt-1 flex items-start gap-1"><Unlock size={12} className="mt-0.5 shrink-0" /> There is no shared "default" passcode — each member sets their own (4–8 digits) the first time they tap "Edit" on one of their requests. "Reset passcode" clears it, so they'll be asked to set a new one next time.</p>
      <p className="text-xs text-slate-400 mt-1 flex items-start gap-1"><Trash2 size={12} className="mt-0.5 shrink-0" /> Removing a team member also permanently removes all of their leave requests from the calendar and reports.</p>
    </div>
  );
}

// ---------- Calendar Labels ----------
function LabelsPanel({ labels, updateLabels }) {
  const [labelDate, setLabelDate] = useState(todayStr());
  const [labelText, setLabelText] = useState("");

  function addLabel() {
    if (!labelText.trim() || !labelDate) return;
    updateLabels([...labels, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: labelDate, text: labelText.trim() }]);
    setLabelText("");
  }

  function removeLabel(id) {
    updateLabels(labels.filter((l) => l.id !== id));
  }

  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Tag size={16} className="text-emerald-600" /> Calendar Labels</div>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div>
          <label className="text-xs font-medium text-slate-500">Date</label>
          <input type="date" value={labelDate} onChange={(e) => setLabelDate(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="text-xs font-medium text-slate-500">Label text</label>
          <input value={labelText} onChange={(e) => setLabelText(e.target.value)} placeholder="e.g. Stocktake, Public Holiday" className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
        </div>
        <button onClick={addLabel} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold transition shadow-sm flex items-center gap-1"><Plus size={14} /> Add</button>
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto">
        {[...labels].sort((a, b) => a.date.localeCompare(b.date)).map((l) => (
          <div key={l.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5">
            <span className="text-slate-600">{l.date}</span>
            <span className="text-slate-700 flex-1 ml-2 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: LABEL_COLOR }}></span>
              {l.text}
            </span>
            <button onClick={() => removeLabel(l.id)} className="text-red-500 hover:text-red-700 text-xs transition">Remove</button>
          </div>
        ))}
        {labels.length === 0 && <div className="text-sm text-slate-400 text-center py-3">No labels added yet.</div>}
      </div>
    </div>
  );
}

// ---------- Locked Dates ----------
function LockedDatesPanel({ lockedRanges, updateLockedRanges }) {
  const [start, setStart] = useState(todayStr());
  const [end, setEnd] = useState(todayStr());
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  function addRange() {
    setError("");
    if (!start || !end) { setError("Please select both a start and end date."); return; }
    if (parseDateStr(end) < parseDateStr(start)) { setError("End date must be on or after start date."); return; }
    updateLockedRanges([...lockedRanges, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, start, end, label: label.trim() }]);
    setLabel("");
  }

  function removeRange(id) {
    updateLockedRanges(lockedRanges.filter((r) => r.id !== id));
  }

  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><Lock size={16} className="text-emerald-600" /> Locked Dates</div>
      <p className="text-xs text-slate-400 mb-3">Lock specific dates (or a date range) to prevent team members from requesting or editing leave on those days — for example a busy sale period or stocktake. This is on top of the automatic month-lock rule. Locked dates appear greyed out on the calendar.</p>
      <div className="flex flex-wrap items-end gap-2 mb-3">
        <div>
          <label className="text-xs font-medium text-slate-500">Start date</label>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">End date</label>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="text-xs font-medium text-slate-500">Reason (optional)</label>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Year-end sale period" className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400" />
        </div>
        <button onClick={addRange} className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-3 py-2 text-sm font-semibold transition shadow-sm flex items-center gap-1"><Lock size={14} /> Lock</button>
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2 mb-3">{error}</div>}
      <div className="space-y-1 max-h-72 overflow-y-auto">
        {[...lockedRanges].sort((a, b) => a.start.localeCompare(b.start)).map((r) => {
          const count = dateRangeArr(r.start, r.end).length;
          return (
            <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
              <span className="text-slate-600 whitespace-nowrap flex items-center gap-1"><Lock size={12} className="text-slate-400" /> {r.start === r.end ? r.start : `${r.start} → ${r.end}`}</span>
              <span className="text-xs text-slate-400">{count} day{count === 1 ? "" : "s"}</span>
              {r.label && <span className="text-slate-700 flex-1 truncate">{r.label}</span>}
              <button onClick={() => removeRange(r.id)} className="text-red-500 hover:text-red-700 text-xs transition">Remove</button>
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
  const [pwChange, setPwChange] = useState("");
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><SettingsIcon size={16} className="text-emerald-600" /> Settings</div>
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-slate-600">Max approved leave requests per day before manager approval is required:</label>
        <input
          type="number"
          min="1"
          value={settings.maxSlotsPerDay}
          onChange={(e) => updateSettings({ ...settings, maxSlotsPerDay: Math.max(1, Number(e.target.value) || 1) })}
          className="w-20 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
        />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-sm text-slate-600">Change manager password:</label>
        <input
          type="text"
          value={pwChange}
          onChange={(e) => setPwChange(e.target.value)}
          placeholder="New password"
          className="border border-slate-200 rounded-lg px-2 py-1 text-sm flex-1 min-w-[140px] focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400"
        />
        <button
          onClick={() => { if (pwChange.trim()) { updateSettings({ ...settings, managerPassword: pwChange.trim() }); setPwChange(""); } }}
          className="bg-slate-600 hover:bg-slate-700 text-white rounded-lg px-3 py-1.5 text-sm font-medium transition shadow-sm"
        >Update</button>
      </div>
      <p className="text-xs text-slate-400 mt-4">Auto-lock rule: months lock automatically from the {LOCK_DAY}th of the prior month. Report reminder: next month's report is due by the {REPORT_DAY}th of this month. These dates are fixed in the app's logic and not editable here. For locking specific dates, see the "Locked Dates" tab. Requests beyond the slot limit above go to "Pending Leave Approvals" in Reports & Alerts.</p>
    </div>
  );
}

// ---------- All Requests Log ----------
function LogPanel({ members, requests, updateRequests, currentYear }) {
  return (
    <div>
      <div className="font-semibold text-slate-800 mb-3 flex items-center gap-1.5"><ClipboardList size={16} className="text-emerald-600" /> All Leave Requests ({currentYear})</div>
      <div className="max-h-[480px] overflow-y-auto space-y-1">
        {requests
          .filter((r) => r.date.startsWith(String(currentYear)))
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((r) => {
            const m = members.find((mm) => mm.id === r.memberId);
            return (
              <div key={r.id} className="flex items-center justify-between text-sm border-b border-slate-50 py-1.5 gap-2">
                <span className="text-slate-600 whitespace-nowrap">{r.date}</span>
                <span className="text-slate-700 font-medium whitespace-nowrap">{m ? m.name : "Unknown"}</span>
                {r.status === "pending" && <Clock size={12} className="text-amber-500" />}
                {r.reason && <span className="text-xs text-slate-400 truncate flex-1">{r.reason}</span>}
                {r.deletionRequested && <Trash2 size={12} className="text-amber-500" />}
                <span className={`text-xs px-2 py-0.5 rounded-full text-white font-medium ${LEAVE_TYPES[r.type]?.color || "bg-slate-400"}`}>{r.type}</span>
                <ConfirmButton
                  label="Delete"
                  confirmLabel="Yes, delete"
                  className="text-red-500 hover:text-red-700 text-xs ml-2 transition"
                  onConfirm={() => updateRequests(requests.filter((x) => x.id !== r.id))}
                />
              </div>
            );
          })}
        {requests.filter((r) => r.date.startsWith(String(currentYear))).length === 0 && (
          <div className="text-sm text-slate-400 text-center py-3">No leave requests recorded yet.</div>
        )}
      </div>
    </div>
  );
}