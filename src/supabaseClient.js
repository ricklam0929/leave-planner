import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const PAGE_SIZE = 1000;

// Changes made on this device that the database hasn't confirmed yet:
// table -> Map(id -> row to upsert, or null to delete). They are laid over
// anything fetched, so a background refresh can never undo a change that is
// still on its way, and a failed save is retried on the next refresh.
const pending = {};
const pendingFor = (table) => (pending[table] ||= new Map());

// One queue per table: saves and fetches run strictly one after another.
const queues = {};
function enqueue(table, job) {
    const next = (queues[table] || Promise.resolve()).then(job, job);
    queues[table] = next.catch(() => {}); // a failure must not stall the queue
    return next;
}

// Supabase returns at most 1,000 rows per request without saying so, which
// silently drops bookings once the table outgrows that, so read page by page.
async function fetchAllRows(table) {
    const rows = [];
    for (;;) {
        const { data, error } = await supabase.from(table).select("*").order("id").range(rows.length, rows.length + PAGE_SIZE - 1);
        if (error) throw error;
        if (!data?.length) return rows;
        rows.push(...data);
    }
}

async function flush(table) {
    const ops = pendingFor(table);
    const batch = [...ops];
    if (!batch.length) return;
    const upserts = batch.filter(([, row]) => row).map(([id, row]) => ({ id, data: row }));
    if (upserts.length) {
        const { error } = await supabase.from(table).upsert(upserts, { onConflict: "id" });
        if (error) throw error;
    }
    const deletes = batch.filter(([, row]) => !row).map(([id]) => id);
    // Ids travel in the URL, so delete in chunks to keep it a sane length.
    for (let i = 0; i < deletes.length; i += 100) {
        const { error } = await supabase.from(table).delete().in("id", deletes.slice(i, i + 100));
        if (error) throw error;
    }
    // Leave alone anything that changed again while this was being written.
    batch.forEach(([id, row]) => { if (ops.get(id) === row) ops.delete(id); });
}

// Latest rows from the database, with this device's unconfirmed changes on top.
export function loadTable(table) {
    return enqueue(table, async () => {
        await flush(table).catch((e) => console.error(e));
        const rows = await fetchAllRows(table);
        const byId = new Map(rows.map((r) => [String(r.id), r.data]));
        pendingFor(table).forEach((row, id) => { if (row) byId.set(id, row); else byId.delete(id); });
        return [...byId.values()];
    });
}

// Save the difference between two versions of a list. Only rows this device
// changed are written and only rows it removed are deleted, so another
// device's newer bookings are never touched.
export function saveChanges(table, before, after) {
    const ops = pendingFor(table);
    const prev = new Map(before.map((item) => [String(item.id), item]));
    const next = new Set(after.map((item) => String(item.id)));
    after.forEach((item) => {
        const old = prev.get(String(item.id));
        if (old !== item && JSON.stringify(old) !== JSON.stringify(item)) ops.set(String(item.id), item);
    });
    prev.forEach((_, id) => { if (!next.has(id)) ops.set(id, null); });
    return enqueue(table, () => flush(table));
}

// Give up on unsaved changes to these rows (a booking that couldn't be saved
// is reported as failed, so it must not quietly go through later).
export function discardChanges(table, ids) {
    ids.forEach((id) => pendingFor(table).delete(String(id)));
}

let pendingSettings = null;
export function loadSettings() {
    return enqueue("leave_settings", async () => {
        const { data, error } = await supabase.from("leave_settings").select("*").eq("id", 1).maybeSingle();
        if (error) throw error;
        return pendingSettings || (data ? data.data : null);
    });
}

export function saveSettings(value) {
    pendingSettings = value;
    return enqueue("leave_settings", async () => {
        const { error } = await supabase.from("leave_settings").upsert({ id: 1, data: value });
        if (pendingSettings === value) pendingSettings = null;
        if (error) throw error;
    });
}
