# skills.md

Katalog skill yang aktif untuk repo ini, kapan dipakai, dan best-practice pemakaiannya. Skill terpasang di `C:\Users\Rafi\.agents\skills\` (global); ini adalah panduan operasionalnya untuk proyek Kanban Dashboard.

---

## Skill wajib untuk proyek ini

### 1. `ponytail` — Senior developer malas, kode terkecil yang lengkap

**Kapan:** default untuk semua pekerjaan kode. Aktif sepanjang sesi sampai "stop ponytail" / "normal mode".

**Inti yang dipakai:**
- Sebelum nulis: daftar scope (pemanggil, tes, fixtures, config, exports) + apa yang bisa rusak.
- Urutan pilihan: skip fitur tak diminta → pakai yang sudah ada di codebase → std lib/platform → dependency terpasang → satu baris → minimum yang jalan.
- Bug fix: **grep semua pemanggil** fungsi yang disentuh, perbaiki akar sekali di kode shared.
- Logika non-trivial baru → tinggalkan **satu tes kecil / assert self-check**. Perubahan trivial tidak butuh tes.
- Shortcut dengan batasan diketahui → komentar `shortcut: <limit>, <kapan upgrade>`.
- **Jangan dipotong:** validasi di batas trust, error handling yang cegah kehilangan data, security, aksesibilitas, kalibrasi hardware, apa yang user minta.

**Level:** `lite` (bangun yang diminta, sebut opsi lebih kecil) · `full` (default, aturan di atas) · `ultra` (juga pertanyakan permintaan).

**Pakai di repo ini untuk:** setiap penulisan kode/hook/komponen. Pakai bersamaan dengan anti-slop saat menyentuh UI.

---

### 2. `impeccable` — Design director, craft production-grade

**Kapan:** setiap permukaan UI baru, redesign, atau refinement visual yang serius. Bukan untuk kode non-UI.

**Mode yang relevan untuk Kanban Dashboard:** **Operate** — user menyelesaikan tugas (dashboard, board, editor). Familiaritas adalah fitur; tool harus "hilang" ke dalam tugas.

**Best practice pakai:**
- Jalankan sekali per sesi: `<skill-base>/scripts/impeccable context` (di Windows tanpa `sh`: `.agents/skills/impeccable/scripts/impeccable.cmd`).
- Muat `reference/operate.md` + `reference/craft-floor.md` sebelum edit UI.
- **Craft floor (cek wajib):** kontras teks ≥4.5:1; bayangan punya offset + blur; spacing rapat-dalam longgar-luar; body measure 65–75ch; motion 150–250ms convey state bukan dekorasi; states hover/disabled/loading/error/empty; theme browser surfaces (selection, caret, scrollbar, focus ring, tabular-nums).
- **Refuse (bukan ban absolut, tapi default):** kartu ukuran sama ikon+judul+teks sebagai struktur; eyebrow/kicker di atas heading (ini **ban**); section number 01/02; modal untuk tugas yang tak butuh interupsi; gradient text; glass/blur dekoratif; bar di satu sisi rounded box; hard offset shadow; sparkline/ring berdiri sebagai konten; monospace sebagai kostum "teknis"; emoji sebagai ikon.
- **Operate-specific:** satu family font sering cukup; fixed rem scale (bukan fluid); rasio 1.125–1.2; aksen warna hanya untuk aksi utama/seleksi/indikator state; skeleton loading (bukan spinner tengah konten); empty state yang mengajar; overlay via `<dialog>`/popover API/portal (jangan clip di `overflow:hidden`).
- Verifikasi render: `.agents/skills/impeccable/scripts/impeccable shot <page>` di ukuran yang dikirim.

---

### 3. `anti-slop-design` — Hilangkan trop AI generik, UI human-grade

**Kapan:** membangun/menyentuh UI, styling, Tailwind, sistem komponen; saat "fix my UI", "make it professional", "de-slop".

**Anti-pattern yang DILARANG (12 trop AI):**
1. Blob `radial-gradient` indigo/purple di sudut dark mode → monokrom deliberate (`#09090b`, `#121214`) + hairline `rgba(255,255,255,0.08)`.
2. Slate/Indigo generik → token semantik OKLCH/HSL dengan kepribadian.
3. Grid 3 kartu identik → layout konten-driven (bento, split-panel, baris workflow).
4. Emoji sebagai ikon (`🚀🔥💡`) → SVG satu stroke (Lucide/Phosphor) 1.5–2px.
5. Vanity stats palsu (`+99.9% uptime`) → telemetri nyata atau hapus.
6. Eyebrow uppercase tracked-out → sentence-case atau hapus.
7. Satu kata italic/highlight gradient → bobot seragam.
8. Duplikasi metrik → satu sumber KPI per viewport.
9. Filter per kartu → page-level control bar tunggal.
10. Widget hiasan (3D globe/map kosong) → bar/sparkline/tabular dengan delta nyata.
11. Button hanya hover → 8-state feedback.
12. Placeholder rusak → SVG inline / aset lokal terverifikasi.

**Aksioma UX:** 1-to-3 (1 aksi utama, max 3 sekunder); 85% (desain untuk skenario mayoritas); larangan duplikasi (1 brand, 1 CTA, 1 filter global per view); mobile-linearity di desktop (jangan dua blok horizontal kompleks bersisian).

**Archetype untuk Kanban Dashboard (Operate):** **A — Quiet Luxury SaaS** (dark canvas `#09090b`, surface `#121215`, aksen cobalt `#3b82f6`, hairline border, radius 6/10/14). Sesuai B2B/pro tool. Token CSS disimpan di `tailwind.config.ts`.

**Quality Gate 7-axis (semua ≥4 sebelum ship):** anti-slop purity, UX speed & 1-to-3, typographic discipline, spacing & geometric math, micro-interactions & motion, accessibility & keyboard flow (WCAG 2.1 AA), mobile & responsive linearity.

---

### 4. `web-design-guidelines` — Audit UI vs Web Interface Guidelines (Vercel)

**Kapan:** saat user bilang "review my UI", "check accessibility", "audit design", "review UX", "check my site against best practices". Bukan untuk eksekusi desain, hanya review.

**Cara pakai:**
1. Baca `references/command.md` (rules dibundel lokal, jangan fetch dari jaringan).
2. Baca file/pattern yang ditarget.
3. Terapkan semua aturan dari guidelines.
4. Output findings dalam format `file:line` yang terse.

**Pakai di repo ini:** jalan akhir sebelum ship UI — jalankan ke `src/components/**/*.{tsx,ts}` setelah polish impeccable. Pelengkap (bukan pengganti) anti-slop gate.

---

## Skill lain yang terpasang (konteks, bukan default proyek)

| Skill | Kapan pakai | Catatan untuk repo ini |
| :--- | :--- | :--- |
| `hallmark` | Saat user minta "build/design something new" atau menyebut Hallmark. **Jangan** dipakai pada desain yang sudah ada kecuali user bilang `/hallmark redesign <path>`. | Alternatif impeccable untuk permukaan baru; pilih satu, jangan tumpuk. |
| `find-skills` | Saat user tanya "how do I do X", "find a skill for X". | Untuk discovery skill tambahan, bukan eksekusi. |
| `caveman` | Voice mode: jawab dulu, fluff hilang, fakta teknis utuh. Aktif sampai "stop caveman"/"normal mode". | Voice saja, bukan skill pekerjaan. |
| `megacave` | Caveman register 文言文 (Classical Chinese). Invoke `/megacave` atau `/caveman wenyan`. | Voice. `disable-model-invocation: true`. |
| `ultracave` | Kompresi maksimum: fragmen, satu kata bila cukup. Invoke `/ultracave`. | Voice. `disable-model-invocation: true`. |

---

## Urutan eksekusi yang disarankan (UI Kanban Dashboard)

1. **`ponytail` (full)** sebagai dasar setiap pekerjaan — kode terkecil yang lengkap.
2. **`impeccable` (Operate mode)** saat membangun board/list/card UI: muat `operate.md` + `craft-floor.md`, pakai archetype A token.
3. **`anti-slop-design`** sebagai checklist 12 trop + 7-axis gate selama build.
4. **`web-design-guidelines`** sebagai audit akhir (`file:line`) sebelum ship.

> Hindari menjalankan `impeccable` + `hallmark` bersamaan pada permukaan yang sama — keduanya punya proses konsep/direction sendiri dan bisa bertabrakan. Pakai satu per permukaan.
