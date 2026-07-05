import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function loadTable(table) {
    const { data, error } = await supabase.from(table).select("*");
    if (error) throw error;
    return (data || []).map((row) => row.data);
}

// Serialize writes per table so a mutation and a quick follow-up (e.g. an Undo,
// or two people on shared tablets) can't interleave and clobber each other.
const saveQueues = {};

// Persist the full array for a table without the old delete-all-then-insert-all
// pattern, which was non-atomic (racing writes 409'd and silently lost data) and
// rewrote every row on each change. Upsert is idempotent (no 409); we then delete
// only the rows that no longer exist locally.
export async function saveTable(table, items) {
    const run = async () => {
        const rows = items.map((item) => ({ id: String(item.id), data: item }));
        const keepIds = new Set(rows.map((r) => r.id));

        if (rows.length) {
            const { error: upErr } = await supabase.from(table).upsert(rows, { onConflict: "id" });
            if (upErr) throw upErr;
        }

        // Remove only ids that are gone now — never a blanket delete, so a partial
        // failure can't wipe the table.
        const { data: existing, error: selErr } = await supabase.from(table).select("id");
        if (selErr) throw selErr;
        const toDelete = (existing || []).map((r) => r.id).filter((id) => !keepIds.has(id));
        if (toDelete.length) {
            const { error: delErr } = await supabase.from(table).delete().in("id", toDelete);
            if (delErr) throw delErr;
        }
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
