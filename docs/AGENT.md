# AGENT.md

Panduan operasional untuk agen AI (manusia atau LLM) yang bekerja di repo ini. Baca sebelum menulis kode apa pun.

Proyek: **Dashboard Task Management & To-Do List berbasis Kanban** (kelas Trello). Rencana lengkap ada di [`docs/perencanaan_dashboard_task_management_kanban.md`](docs/perencanaan_dashboard_task_management_kanban.md).

---

## 1. Bahasa & Framework

| Lapisan | Pilihan | Catatan |
| :--- | :--- | :--- |
| Framework | **Next.js 15 (App Router)** | Server Components + Route Handlers. Bukan Pages Router. |
| Bahasa | **TypeScript** (`strict: true`) | Tanpa `any` di kode produksi; `unknown` + type guard di batas trust. |
| Styling | **Tailwind CSS** | Utility-first. Token warna via `tailwind.config.ts` (lihat §Code Style). |
| Runtime UI | **React 18/19** (bawaan Next.js) | — |
| Database / Backend | **Firebase** (Firestore + Auth + opsional App Check) | Firestore untuk data; Firebase Auth untuk sesi; tidak ada DB SQL. |
| Drag-and-drop | Library yang stabil & accessible (mis. `@dnd-kit/core`) | Pilih satu, pakai konsisten. Jangan tulis DnD sendiri. |

> **Konflik yang sudah diputuskan:** dokumen awal menyebut "React VITE" bersamaan dengan Next.js 15. Ini bertentangan (Next.js memakai React sebagai runtime-nya). Repo ini memakai **Next.js 15 saja**. Vite hanya jika kelak ada alat/build terpisah yang membutuhkannya — bukan untuk app utama.

---

## 2. Arsitektur & Struktur Direktori

Peta lokasi agar agen tidak membuat file duplikat atau salah menempatkan komponen. Repo masih kosong; ini adalah struktur target.

```
.
├── docs/
│   └── perencanaan_dashboard_task_management_kanban.md   # sumber rencana, jangan diubah tanpa konfirmasi
├── public/                                              # aset statis (favicon, svg)
├── src/
│   app/
│   │   ├── layout.tsx                # root layout, provider global (Auth, Theme)
│   │   ├── page.tsx                  # landing / redirect ke board atau login
│   │   ├── (auth)/
│   │   │   └── login/page.tsx        # halaman login Firebase Auth
│   │   └── (dashboard)/
│   │       ├── layout.tsx            # shell: sidebar + topbar + filter bar
│   │       ├── boards/
│   │       │   └── [boardId]/page.tsx   # Board View (Kanban) + switcher ke List View
│   │       └── my-tasks/page.tsx        # To-Do List View (My Tasks)
│   ├── components/
│   │   ├── board/                    # BoardView, ListView, Column, CardItem, CardDetailDrawer
│   │   ├── ui/                       # primitif: Button, Input, Modal, Avatar, Badge, Checkbox
│   │   └── layout/                   # Sidebar, Topbar, FilterBar, SummaryMetrics
│   ├── lib/
│   │   ├── firebase.ts               # init client SDK; baca dari env, JANGAN hardcode
│   │   ├── firestore/
│   │   │   ├── board.ts              # CRUD 6 koleksi ERD + onSnapshot workspace
│   │   │   └── assemble.ts           # gabung koleksi → view model Board
│   │   ├── auth.ts                   # wrapper sesi + role (admin/member/viewer)
│   │   └── utils.ts                  # cn(), formatting tanggal, dll
│   ├── hooks/                        # useBoard, useCards, useOptimisticMove, useAuth
│   ├── stores/                       # state klien (mis. zustand) bila perlu; hindari jika bisa
│   ├── types/                        # tipe domain: Board, List, Card, User, dsb.
│   └── middleware.ts                 # proteksi rute via Firebase session cookie
├── firestore.rules                   # Security Rules (TRUST BOUNDARY — lihat §Security)
├── firestore.indexes.json            # composite indexes
├── .env.local                        # rahasia, JANGAN di-commit
├── .env.example                      # template tanpa nilai rahasia
├── tailwind.config.ts
├── tsconfig.json
├── next.config.mjs
└── package.json
```

### Peta file penting (cegah duplikat)

| Tanggung jawab | Letak tunggal | Jangan buat di |
| :--- | :--- | :--- |
| Inisialisasi Firebase | `src/lib/firebase.ts` | komponen / page |
| Sinkronisasi board (Firestore) | `src/lib/firestore/board.ts` | langsung di komponen |
| Sinkronisasi rutinitas harian | `src/lib/firestore/routine.ts` + `src/lib/routine.ts` (logika murni) | langsung di komponen |
| State + aksi rutinitas | `src/hooks/use-routines.ts` | di komponen matrix |
| Bentuk view model dari koleksi | `src/lib/firestore/assemble.ts` | di komponen / hook |
| Primitif UI (Button, Input, Modal) | `src/components/ui/` | duplikat per fitur |
| Tipe domain | `src/types/` | inline di komponen |
| Posisi / ordering card | `src/lib/firestore/board.ts` memakai helper `src/lib/utils.ts` | di komponen / hook |
| Keputusan desain visual | lihat `skills.md` (impeccable + DESIGN.md bila ada) | hardcoded di banyak tempat |

> Koleksi rutinitas (`routines`, `routine_logs`) sengaja terpisah dari ERD board. Satu log per
> `routine+date` memakai doc id deterministik `${routineId}|${date}` agar refresh tidak membuat duplikat.

---

## 3. Code Style

- **TypeScript strict.** `strict: true`, `noUncheckedIndexedAccess` disarankan. Tanpa `any` produksi.
- **Functional components**, hook-based. Tanpa class component kecuali error boundary.
- **Named exports** sebagai default; satu komponen utama per file.
- **Path alias `@/*`** → `src/*`. Hindari import relatif panjang (`../../../`).
- **Server Component default.** Tandai `"use client"` hanya bila perlu state/effect/event handler.
- **Tailwind utility-first.** Token semantik di `tailwind.config.ts` (`canvas`, `surface`, `border-subtle`, `accent`, `text-primary`, `text-muted`). Hindari `bg-[#...]` acak; jika dipakai, taruh di token dulu.
- **Satu sumber kebenaran untuk angka/metrik.** Hitung Total Task / In Progress / Overdue di satu tempat; jangan duplikasi per kartu (anti-slop).
- **State: optimistic UI untuk drag.** Update state klien dulu → request Firestore → rollback + toast saat gagal. Lihat §Alur Teknis di dokumen perencanaan.
- **`position` memakai fractional indexing** (kelipatan 1000, lalu rata-rata saat sisip). JANGAN pakai integer berurutan 1,2,3 — memaksa update massal.
- **Komentar hanya "kenapa"**, bukan "apa". Satu baris jika kode tidak menunjukkannya sendiri.
- **Konvensional commit:** `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`. Batas 72 char pada subjek.
- **Format:** Prettier + ESLint (Next.js config). Jangan disable aturan tanpa alasan tertulis.

---

## 4. Batasan & Larangan (Guardrails / Do's & Don'ts)

### DON'T (keras)

- ❌ **Jangan memodifikasi `firestore.rules`, `firestore.indexes.json`, atau skema koleksi lama tanpa konfirmasi eksplisit.** Perubahan bisa membuka lubang akses atau merusak query produksi.
- ❌ **Jangan menyentuh file `.env` / `.env.local` atau menuliskan API key / secret secara hardcode** di kode apa pun (client maupun server). Semua kredensial lewat env.
- ❌ **Jangan commit `.env*`** yang berisi nilai rahasia. Hanya `.env.example` (tanpa nilai) yang boleh di-commit.
- ❌ **Jangan menaruh Firebase Admin SDK / service account key di kode klien.** Hanya di Route Handlers/Server yang terlindungi.
- ❌ **Jangan disable `strict` TypeScript atau aturan ESLint** untuk "menyelesaikan" error. Perbaiki akar masalahnya.
- ❌ **Jangan menulis query Firestore yang membaca seluruh koleksi lalu memfilter di klien.** Gunakan `where()` + index.
- ❌ **Jangan menyimpan `position` sebagai integer berurutan** (lihat §Code Style).
- ❌ **Jangan menambah dependency untuk sesuatu yang bisa 3-5 baris** atau sudah ada di codebase/std lib.
- ❌ **Jangan menambahkan fitur/opsi/fleksibilitas yang tidak diminta.** Sebut saja dalam satu baris, biarkan user memilih.
- ❌ **Jangan memodifikasi `docs/perencanaan_dashboard_task_management_kanban.md`** tanpa konfirmasi — itu sumber rencana.

### DO

- ✅ Sebelum edit fungsi shared, **grep semua pemanggil**; perbaiki akar masalah sekali di tempat shared.
- ✅ Di batas trust (input form, data dari klien, webhook), **validasi & sanitize** sebelum tulis ke Firestore.
- ✅ Bungkus operasi Firestore yang mengubah data dengan **error handling + rollback** (optimistic UI).
- ✅ Tulis **Security Rules** yang cocok dengan skema (lihat §Security).
- ✅ Logika non-trivial baru (branch/loop/parser/uang/keamanan) tinggalkan **satu tes kecil atau assert self-check**. Perubahan trivial tidak butuh tes.
- ✅ Hapus kode mati & duplikat. **Deletion beats addition.**
- ✅ Jaga struktur & konvensi yang sudah ada; jangan ciptakan lapisan/wrapper baru tanpa kebutuhan.
- ✅ Pertahankan struktur file sesuai §2; bila ragu tanya, jangan asal buat folder baru.

---

## 5. Security (Best Practice)

Firebase adalah backend; **Security Rules adalah trust boundary utama**, bukan middleware saja.

### Firestore Security Rules (`firestore.rules`)

- **Default deny.** `allow read, write: if false;` lalu buka per koleksi dengan syarat spesifik.
- **Sementara (auth belum aktif):** 6 koleksi ERD (`boards`, `lists`, `cards`, `card_checklists`, `card_comments`, `card_assignees`) dibuka `allow create, update, delete: if true` dengan validasi tipe/panjang field, agar dashboard bisa dipakai. Wajib diganti auth + cek `board_members` sebelum deploy publik.
- **Autentikasi wajib** untuk semua akses data board: `request.auth != null`.
- **Role-based via `board_members`:** admin → write; member → write card/list; viewer → read only. Verifikasi role lewat `get()` ke dokumen `board_members` sebelum izinkan.
- **Validasi field di rules** (`request.resource.data.X` sesuai tipe/nilai) — jangan andalkan validasi klien saja.
- **Batas trust:** data yang ditulis klien tidak boleh dipercaya. Rules memvalidasi; Route Handler memvalidasi ulang untuk operasi sensitif.
- **`cards.position`** boleh ditulis pemilik kartu, tapi rules memastikan nilai tetap number dan dalam rentang wajar.

### Auth & Sesi

- **Firebase Auth** (Email/Password atau OAuth). Simpan session cookie via `next/cookies` untuk middleware; jangan simpan token ID di `localStorage` untuk SSR.
- **Middleware (`src/middleware.ts`)** cek session cookie, redirect `/login` bila tidak ada, untuk seluruh rute `(dashboard)/*`.
- **Admin SDK hanya di server.** Service account key dari env (`FIREBASE_ADMIN_*`), tidak pernah di-bundle ke klien.

### Rahasia & Konfigurasi

- `.env.local` berisi `NEXT_PUBLIC_FIREBASE_*` (config publik boleh `NEXT_PUBLIC_`) dan `FIREBASE_ADMIN_*` (hanya server, TANPA prefix `NEXT_PUBLIC_`).
- Verifikasi: tidak ada `NEXT_PUBLIC_` pada key admin. Tidak ada key yang di-hardcode.
- App Check (opsional tapi disarankan) untuk melindungi Firestore dari klien non-app.

### Validasi & Data

- Field enum (`priority`, `role`, `visibility`) divalidasi di rules maupun zod di Route Handler.
- `due_date` disimpan ISO string; validasi format sebelum simpan.
- Mencegah IDOR: akses `boards/[boardId]` hanya jika user adalah member (cek via rules + middleware).

### Logging & Error

- Jangan log nilai sensitif (email lengkap, token). Log hanya ID + tipe event.
- Error ke user: namai masalah + cara pemulihan (mis. "Gagal memindahkan kartu. Kartu dikembalikan. Coba lagi."). Bukan stack trace.

---

## 6. Alur Teknis Inti (ringkas, detail di dokumen perencanaan)

- **Drag-and-drop:** optimistic update → tulis `position` fractional → rollback + toast saat gagal.
- **Single source of truth status:** kartu ke kolom `Done` → sinkron `is_completed = true` agar To-Do View & metrik konsisten.
- **Real-time (opsional):** `onSnapshot` Firestore per board untuk kolaborasi; jangan polling berat.
- **Dual-view:** satu sumber data, dua presentasi (Kanban vs List). Filter global di page level, bukan per kartu.

---

## 7. Cara agen bekerja di repo ini

1. Baca dokumen perencanaan + `skills.md` sebelum mulai fitur.
2. Daftar semua tempat yang harus tersentuh: pemanggil, tes, fixtures, config, exports.
2. Pilih perubahan **terkecil yang lengkap**. Tidak ada abstraksi/opsi/boilerplate yang tidak diminta.
4. Selesai: sebut satu-dua baris apa yang dilewati / tidak diperiksa, dan risiko yang harus diketahui user.
