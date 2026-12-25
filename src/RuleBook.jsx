import { useEffect } from "react";
import { BookOpen, X } from "@phosphor-icons/react";

// The team's leave rules in plain words. Numbers come from the live settings
// and the constants the checks themselves use, so the book can't drift from
// what the app enforces. When a rule changes in App.jsx, update its wording here.
function sections(settings, r) {
  return [
    { title: "Before you request", items: [
      ["Book early", `Each month locks on the ${r.LOCK_DAY}th of the month before. For example, March locks on ${r.LOCK_DAY} February. After that, only the manager can make changes.`],
      ["Locked dates", "The manager can also lock busy periods. Locked and full days are grey on the calendar."],
      ["Your passcode", "You need your own passcode to request, change or delete your leave. If you forget it, ask the manager for a starter code."],
    ] },
    { title: "How many people can be off", items: [
      [`${settings.maxSlotsPerDay} people a day`, `At most ${settings.maxSlotsPerDay} people can be off on the same day, first come, first served. OFF days count. Working shifts (A and C) don't, and neither do PL, SPL or the OFF days within them.`],
      ["Keyholders", "Two keyholders can't be off on the same day."],
    ] },
    { title: "OFF days", items: [
      [`At most ${r.OFF_PER_WEEK} a week`, `For days in a row, you can have ${r.OFF_PER_WEEK} OFF for every 7 days or part of 7: up to 7 days, ${r.OFF_PER_WEEK} OFF; 8 to 14 days, ${r.OFF_PER_WEEK * 2} OFF. The rest must be another type, such as AL or PH.`],
      ["At least 2 a week", `Leave of 7 days or more needs at least ${r.OFF_PER_WEEK} OFF for every full 7 days: 7 to 13 days, ${r.OFF_PER_WEEK} OFF; 14 days, ${r.OFF_PER_WEEK * 2} OFF. They can fall on any days of the leave.`],
      ["No single-day gaps", "If you're off either side of one empty day, request that day too or mark it as a working shift (A or C)."],
    ] },
    { title: "Leave types", items: [
      ["AL · Annual Leave", `${r.DEFAULT_AL_ENTITLEMENT} days a year unless the manager has set a different number for you. Aim to use at least ${Math.round(r.AL_H1_TARGET * 100)}% by 30 June.`],
      ["PH · Public Holiday", `You earn 1 day for each public holiday the store opens${r.phDays ? ` (${r.phDays} this planning year)` : ""}, usable from the 1st of that month. Unused days carry forward within the year, but you can hold only ${r.PH_MAX_HELD} at a time. Any earned above that are lost.`],
      ["Leave on a public holiday", "It must be booked as PH, unless you're working a shift. On the first day of Chinese New Year the store is closed, so that day neither earns nor uses a PH day."],
      ["CCL · Child Care Leave", "For eligible staff. It builds up through the year and can't be taken in advance."],
      ["RO · Time in-lieu Off", "Always needs the manager's approval. It stays pending until then."],
      ["PL · Paternity Leave", "Only for staff the manager has set up, within their own dates and number of days. The OFF-day rules don't apply, but still mark your days off as OFF."],
      ["SPL · Shared Parental Leave", "Same as PL. Use up your PL first, then SPL."],
      ["BL · Birthday Leave", "Follows the same daily limit and OFF-day rules as other leave."],
      ["The final roster decides", "Once the final roster is out, your leave and balance are updated to match it. Leave you booked but didn't take comes back to you."],
      ["Sick on an AL day", "Sick leave isn't granted on a day booked as AL. The AL stays used."],
    ] },
  ];
}

export default function RuleBook({ settings, rules, onClose }) {
  // Capture phase, so Escape closes only the rule book and not a request form
  // that's open behind it.
  useEffect(() => {
    const h = e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[65] animate-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="rulebook-title" className="bg-white rounded-sm shadow-xl w-full max-w-lg max-h-[88vh] flex flex-col animate-modal" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h2 id="rulebook-title" className="font-semibold text-slate-800 flex items-center gap-2 tracking-normal uppercase" style={{ fontFamily: "Jost, sans-serif" }}><BookOpen size={18} className="text-hunter-600" />Leave Rule Book</h2>
          <button autoFocus aria-label="Close rule book" onClick={onClose} className="p-2 rounded-sm hover:bg-slate-100 transition"><X size={20} className="text-slate-500" /></button>
        </div>
        <div className="overflow-y-auto custom-scrollbar px-4 pb-5">
          {sections(settings, rules).map(sec => (
            <section key={sec.title} className="pt-4">
              <h3 className="text-xs font-semibold text-hunter-700 uppercase tracking-wide pb-1.5 border-b border-hunter-200">{sec.title}</h3>
              <dl className="divide-y divide-slate-100">
                {sec.items.map(([name, text]) => (
                  <div key={name} className="py-2.5 sm:grid sm:grid-cols-[150px_1fr] sm:gap-4">
                    <dt className="text-sm font-semibold text-slate-800">{name}</dt>
                    <dd className="text-sm text-slate-600 leading-relaxed">{text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <p className="text-sm text-slate-500 pt-4 border-t border-slate-100">Something urgent, or a case the rules don't cover? Speak to your manager, who can allow an exception to the daily limit, keyholder and OFF-day rules.</p>
        </div>
      </div>
    </div>
  );
}
