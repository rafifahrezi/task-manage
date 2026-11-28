# Perencanaan Dashboard Task Management & To-Do List (Kanban)

Dalam merancang **Dashboard Task Management & To-Do List berbasis Kanban** (seperti Trello), tahap *planning* yang matang sangat penting agar aplikasi tidak sekadar menjadi papan geser (*drag-and-drop*), tetapi benar-benar menjaga konsistensi urutan data, status tugas, serta kolaborasi tim.

Berikut adalah struktur pemahaman perencanaan (*planning*) dari sisi arsitektur sistem, desain database, alur teknis, hingga antarmuka:

---

## 1. Penentuan Scope & Core Features (MVP)

Pisahkan fitur utama agar pengembangan terfokus dan terukur:

* **Workspace & Board:** Pemisahan proyek atau tim (misal: *Board Proyek Web*, *Board Operasional*).
* **Lists / Columns (Tahapan Kerja):** Kolom vertikal dinamis yang merepresentasikan alur kerja (contoh default: `Backlog`, `To Do`, `In Progress`, `Review`, `Done`).
* **Cards / Tasks:** Item pekerjaan di dalam kolom yang memuat judul, deskripsi, *due date*, label prioritas, *checklist* sub-tugas, lampiran, dan *assignee* (anggota tim yang bertanggung jawab).
* **Interaksi Utama:** *Drag-and-drop* kartu antar kolom maupun pengurutan ulang (*reordering*) di dalam kolom yang sama.
* **To-Do List View (Personal/Ringkasan):** Tampilan daftar tugas harian yang berfokus pada tugas milik pengguna yang sedang login (*My Tasks*) beserta indikator *deadline* dan status selesai (*checkbox*).
* **Kolaborasi & Audit Log:** Komentar per kartu, *mention* anggota, dan riwayat aktivitas (*activity log* seperti *"Rafi memindahkan kartu ini ke Done"*).

---

## 2. Perancangan Struktur Database (ERD & Ordering Logic)

Tantangan terbesar pada papan Kanban adalah menyimpan **urutan kartu dan kolom** secara efisien saat terjadi *drag-and-drop*.

### Struktur Entitas & Tabel

| Entitas / Tabel | Kolom Penting | Catatan Arsitektur |
| :--- | :--- | :--- |
| `users` | `id`, `name`, `email`, `avatar` | Data anggota tim. |
| `boards` | `id`, `title`, `owner_id`, `visibility` | Wadah utama proyek. |
| `board_members` | `board_id`, `user_id`, `role` (`admin`, `member`, `viewer`) | Mengatur hak akses edit/lihat. |
| `lists` | `id`, `board_id`, `title`, `position` | Menyimpan kolom tahapan kerja. |
| `cards` | `id`, `list_id`, `title`, `description`, `position`, `priority`, `due_date`, `is_completed` | Menyimpan detail task dan status to-do. |
| `card_assignees` | `card_id`, `user_id` | Relasi *many-to-many* jika 1 task dikerjakan lebih dari 1 orang. |
| `card_checklists` | `id`, `card_id`, `title`, `is_done`, `position` | Sub-tugas (*to-do list* kecil di dalam kartu). |
| `card_comments` | `id`, `card_id`, `user_id`, `body`, `created_at` | Diskusi tim per kartu. |

### Strategi Menyimpan `position` (Urutan Drag-and-Drop)

* **Hindari Integer Berurutan (`1, 2, 3, 4`):** Memindahkan 1 kartu ke posisi atas akan memaksa *update* massal pada seluruh kartu di bawahnya.
* **Gunakan Fractional Indexing (Float / Gap Numbering):** Beri jarak nilai posisi (misal kelipatan `1000`, `2000`, `3000`, atau `65536`). Jika kartu disisipkan di antara `1000` dan `2000`, posisinya cukup diisi `(1000 + 2000) / 2 = 1500`. Dengan pendekatan ini, hanya **1 baris database** yang perlu diperbarui.

---

## 3. Perancangan UI/UX & Layout Dashboard

Agar dashboard nyaman digunakan untuk manajemen tim sekaligus *to-do list* harian, gabungkan dua pola tampilan:

1. **Top Summary & Filter Bar**
   * Filter cepat berdasarkan *Assignee* (`"Tugas Saya"`), *Label/Prioritas*, dan *Due Date* (`Overdue`, `Due Today`).
   * Ringkasan metrik ringkas: **Total Task**, **In Progress**, **Overdue**, dan **Persentase Selesai**.
2. **Dual-View Switcher (Kanban vs. To-Do List)**
   * **Board View (Kanban):** Kolom horizontal yang dapat di-*scroll* dengan kartu ringkas (menampilkan judul, *badge* tanggal, progres checklist `2/5`, dan avatar *assignee*).
   * **List / To-Do View:** Tampilan tabel atau daftar vertikal yang dikelompokkan berdasarkan `Today`, `Upcoming`, dan `Completed` untuk eksekusi cepat menggunakan centang (*checkbox*).
3. **Card Detail Modal / Slide-over Drawer**
   * Saat kartu diklik, buka panel detail di sisi kanan atau modal tengah untuk mengedit deskripsi, menambah *checklist*, menetapkan anggota, dan menulis komentar tanpa meninggalkan papan.

---

## 4. Alur Teknis & State Management (Optimistic UI)

Pada aplikasi seperti Trello, kecepatan respons antarmuka sangat krusial:

* **Optimistic UI Update:** Saat pengguna menggeser kartu dari kolom `To Do` ke `In Progress`, langsung perbarui posisi kartu di *state* frontend terlebih dahulu sebelum *request* API selesai. Jika API gagal, kembalikan kartu ke posisi semula (*rollback*) dan tampilkan notifikasi *error*.
* **Single Source of Truth Status:** Jika sebuah kartu dipindahkan ke kolom paling akhir (misal kolom yang ditandai sebagai `Done`), otomatis sinkronkan status `is_completed = true` agar tampilan *To-Do List* dan statistik dashboard ikut terbarui secara konsisten.
* **Real-time Sync (Opsional untuk Tim Aktif):** Gunakan WebSockets atau *polling* ringan agar ketika satu anggota memindahkan kartu atau menambah komentar, anggota lain langsung melihat perubahannya tanpa perlu *refresh* halaman.