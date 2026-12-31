// Back up and restore progress.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, setCaught, setFav, setCooked } from "../state.js";
import { R, C, I, TITLES, MILLED, OUTFITS, isCatch, canBrand } from "../data.js";

const backupCode = () => JSON.stringify({ cooked: Object.keys(state.cooked), favs: Object.keys(state.favs), caught: Object.keys(state.caught), branded: Object.keys(state.branded), titles: Object.keys(state.titles), crafted: Object.keys(state.crafted), outfits: Object.keys(state.outfits) });

/** Merge a backup (code text or file contents) into this device. Returns a message. */
function restoreBackup(textIn) {
  const data = JSON.parse(textIn);
  const cooked = (data.cooked || []).filter(id => R.has(id));
  const favs = (data.favs || []).filter(id => R.has(id));
  const caught = (data.caught || []).filter(id => isCatch(I.get(id)));
  const branded = (data.branded || []).filter(id => canBrand(C.get(id) || I.get(id) || {}));
  const titles = (data.titles || []).filter(id => TITLES.some(t => t.id === id));
  const crafted = (data.crafted || []).filter(key => MILLED.some(x => x.key === key));
  const outfits = (data.outfits || []).filter(id => OUTFITS.some(o => o.id === id));
  if (!cooked.length && !favs.length && !caught.length && !branded.length && !titles.length && !crafted.length && !outfits.length) throw new Error("empty");
  cooked.forEach(id => setCooked(id, true));
  favs.forEach(id => setFav(id, true));
  caught.forEach(id => setCaught(id, true));
  branded.forEach(id => { state.branded[id] = true; });
  titles.forEach(id => { state.titles[id] = true; });
  crafted.forEach(key => { state.crafted[key] = true; });
  outfits.forEach(id => { state.outfits[id] = true; });
  save();
  return `Restored ${cooked.length} cooked, ${favs.length} favorite recipes, ${caught.length} caught fish and bugs, ${titles.length} titles, ${crafted.length} crafted windmill items, ${outfits.length} outfits and ${branded.length} brands.`;
}

function backupFile() {
  const day = new Date().toISOString().slice(0, 10);
  return new File([backupCode()], `grand-bazaar-backup-${day}.json`, { type: "application/json" });
}

export const backupScreen = () => ({
  title: "Back up progress",
  back: true,
  html: `
    <p class="hint">Your cooked recipes, favorites, caught fish and bugs, titles, crafted windmill items, outfits and brands are saved on this device only. To move them to another device (for example from your iPhone to your iPad), share a backup file and restore it on the other device. Restoring only <b>adds</b> ticks; it never removes any.</p>
    <div class="section-title">Easiest: backup file</div>
    <div class="card">
      <p class="hint" style="margin:0 0 .8rem"><b>On this device:</b> tap Share and choose AirDrop (to your other device) or Save to Files.<br><b>On the other device:</b> open Back up here, tap Restore from file and pick it.</p>
      <div class="btn-row">
        <button class="chip on" id="share">${ICON.share} Share backup file</button>
        <label class="chip file-btn">${ICON.upload} Restore from file<input type="file" id="file" accept=".json,application/json,text/plain"></label>
      </div>
      <div class="hint" id="file-msg" style="margin:.7rem 0 0"></div>
    </div>
    <div class="section-title">Or: copy and paste a code</div>
    <div class="card">
      <div class="field"><label for="code">Your backup code</label>
        <textarea id="code" class="code" readonly>${esc(backupCode())}</textarea></div>
      <button class="chip on" id="copy">Copy code</button> <span class="hint" id="copied"></span>
    </div>
    <div class="card">
      <div class="field"><label for="paste">Restore from a code</label>
        <textarea id="paste" class="code" placeholder="Paste a backup code here"></textarea></div>
      <button class="chip" id="restore">Restore</button> <span class="hint" id="restored"></span>
    </div>`,
  bind(main) {
    const done = (el, msg) => { $(el, main).textContent = msg; $("#code", main).value = backupCode(); };
    $("#share", main).onclick = async () => {
      const file = backupFile();
      try {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Grand Bazaar Guide backup" });
          $("#file-msg", main).textContent = "Shared.";
        } else {
          // no share sheet (e.g. a desktop browser): download the file instead
          const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          $("#file-msg", main).textContent = `Saved ${file.name}.`;
        }
      } catch (e) {
        if (e.name !== "AbortError") $("#file-msg", main).textContent = "Couldn't share the file. Try the copy-and-paste code below.";
      }
    };
    $("#file", main).onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try { done("#file-msg", restoreBackup(await f.text())); }
      catch { $("#file-msg", main).textContent = "That file isn't a Grand Bazaar Guide backup."; }
      e.target.value = "";
    };
    $("#copy", main).onclick = async () => {
      const t = $("#code", main);
      try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand("copy"); }
      $("#copied", main).textContent = "Copied!";
    };
    $("#restore", main).onclick = () => {
      try { done("#restored", restoreBackup($("#paste", main).value)); }
      catch { $("#restored", main).textContent = "That code doesn't look right."; }
    };
  },
});
