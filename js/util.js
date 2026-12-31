// Small helpers used everywhere.

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
export const $ = (sel, el = document) => el.querySelector(sel);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmt = n => n == null ? "—" : n.toLocaleString("en-US");
export const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ'‘’]/g, ""); // accents and apostrophes don't matter when searching
