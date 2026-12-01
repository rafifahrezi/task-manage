"use client";

import { collection, doc, onSnapshot, orderBy, query, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { logDocId } from "@/lib/routine";
import type { RoutineDoc, RoutineLogDoc, WithId } from "@/types/firestore";
import type { RoutineStatus } from "@/types/domain";

export { logDocId };

export function subscribeRoutines(
  onData: (snapshot: { routines: WithId<RoutineDoc>[]; logs: WithId<RoutineLogDoc>[] }) => void,
  onError: (message: string) => void,
): () => void {
  if (!db) return () => {};

  const state: { routines: WithId<RoutineDoc>[]; logs: WithId<RoutineLogDoc>[] } = { routines: [], logs: [] };
  let cancelled = false;

  const emit = () => {
    if (!cancelled) onData({ ...state });
  };

  const unsubs = [
    onSnapshot(
      query(collection(db, "routines"), orderBy("position")),
      (snapshot) => {
        state.routines = snapshot.docs.map((entry) => ({ id: entry.id, ...(entry.data() as RoutineDoc) }));
        emit();
      },
      () => onError(`Firestore menolak akses ke koleksi "routines". Periksa rules.`),
    ),
    onSnapshot(
      collection(db, "routine_logs"),
      (snapshot) => {
        state.logs = snapshot.docs.map((entry) => ({ id: entry.id, ...(entry.data() as RoutineLogDoc) }));
        emit();
      },
      () => onError(`Firestore menolak akses ke koleksi "routine_logs". Periksa rules.`),
    ),
  ];

  return () => {
    cancelled = true;
    unsubs.forEach((unsubscribe) => unsubscribe());
  };
}

export async function createRoutineDoc(title: string, position: number): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await setDoc(doc(collection(db, "routines")), {
    title,
    position,
    archived_at: null,
    created_at: new Date().toISOString(),
  } satisfies RoutineDoc);
}

export async function patchRoutineDoc(
  routineId: string,
  patch: Partial<Pick<RoutineDoc, "title" | "position">> & { archived_at?: string | null },
): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await updateDoc(doc(db, "routines", routineId), patch);
}

export async function setRoutineStatus(routineId: string, date: string, status: RoutineStatus, title: string): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  await setDoc(doc(db, "routine_logs", logDocId(routineId, date)), {
    routine_id: routineId,
    date,
    status,
    title,
    updated_at: new Date().toISOString(),
  } satisfies RoutineLogDoc);
}

/** Deletes a routine and its logs only; history rows before archive are kept by design. */
export async function deleteRoutineDoc(routineId: string, logIds: string[]): Promise<void> {
  if (!db) throw new Error("Firestore belum dikonfigurasi.");
  const batch = writeBatch(db);
  batch.delete(doc(db, "routines", routineId));
  for (const logId of logIds) batch.delete(doc(db, "routine_logs", logId));
  await batch.commit();
}
