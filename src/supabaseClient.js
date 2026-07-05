import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Per-table snapshot of the last-persisted state (id -> serialized row.data) so
// saves can diff and only write what changed instead of rewriting all 220+ rows.
const snapshots = {};

export async function loadTable(table) {
    const { data, error } = await supabase.from(table).select("*");
    if (error) throw error;
    const rows = data || [];
    snapshots[table] = new Map(rows.map((r) => [String(r.id), JSON.stringify(r.data)]));
    return rows.map((row) => row.data);
}

// Serialize writes per table so a mutation and a quick follow-up (e.g. an Undo,
// or two people on shared tablets) can't interleave and clobber each other.
const saveQueues = {};

// Persist the array for a table incrementally, replacing the old
// delete-all-then-insert-all pattern, which was non-atomic (racing writes 409'd
// and silently lost data) and rewrote every row on each change. We upsert only
// the rows whose data actually changed (idempotent, no 409) and delete only the
// ids that were removed — diffed against the snapshot of what we last persisted.
export async function saveTable(table, items) {
    const run = async () => {
        const prev = snapshots[table] || new Map();
        const next = new Map(items.map((item) => [String(item.id), JSON.stringify(item)]));

        const changed = items.filter((item) => prev.get(String(item.id)) !== next.get(String(item.id)));
        if (changed.length) {
            const rows = changed.map((item) => ({ id: String(item.id), data: item }));
            const { error: upErr } = await supabase.from(table).upsert(rows, { onConflict: "id" });
            if (upErr) throw upErr;
        }

        // Remove only ids that existed before but are gone now — never a blanket
        // delete, so a partial failure can't wipe the table.
        const toDelete = [...prev.keys()].filter((id) => !next.has(id));
        if (toDelete.length) {
            const { error: delErr } = await supabase.from(table).delete().in("id", toDelete);
            if (delErr) throw delErr;
        }

        snapshots[table] = next; // advance snapshot only after a successful write
    };

    // Chain onto any in-flight save for this table so writes apply in order.
    const prev = saveQueues[table] || Promise.resolve();
    const next = prev.then(run, run); // run regardless of the prior save's outcome
    saveQueues[table] = next.catch(() => {}); // a failure must not stall the chain
    return next;
}

export async function loadSettings() {
    const { data, error } = await supabase.from("leave_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data ? data.data : null;
}

export async function saveSettings(value) {
    const { error } = await supabase.from("leave_settings").upsert({ id: 1, data: value });
    if (error) throw error;
}
