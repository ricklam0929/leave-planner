import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function loadTable(table) {
    const { data, error } = await supabase.from(table).select("*");
    if (error) throw error;
    return (data || []).map((row) => row.data);
}

export async function saveTable(table, items) {
    const { error: delErr } = await supabase.from(table).delete().not("id", "is", null);
    if (delErr) throw delErr;
    if (items.length) {
        const rows = items.map((item) => ({ id: String(item.id), data: item }));
        const { error: insErr } = await supabase.from(table).insert(rows);
        if (insErr) throw insErr;
    }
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