/** Turns a Firestore failure into a message that names the cause and the fix. */
export function describeFirestoreError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  if (code === "permission-denied") {
    return "Firestore menolak akses (permission-denied). Publish firestore.rules di Firebase Console → Firestore → Rules.";
  }
  if (code === "unavailable") {
    return "Tidak bisa menghubungi Firestore. Periksa koneksi lalu coba lagi.";
  }
  console.error("Firestore error:", code || error);
  return "Terjadi kesalahan saat menyimpan. Coba lagi.";
}
