"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { describeFirestoreError } from "@/lib/firestore/errors";
import {
  createRoutineDoc,
  deleteRoutineDoc,
  logDocId,
  patchRoutineDoc,
  setRoutineStatus,
  subscribeRoutines,
} from "@/lib/firestore/routine";
import { isFirebaseConfigured } from "@/lib/firebase";
import { nextPosition } from "@/lib/utils";
import { nextStatus } from "@/lib/routine";
import type { Routine, RoutineStatus } from "@/types/domain";
import type { RoutineDoc, RoutineLogDoc, WithId } from "@/types/firestore";

const empty: { routines: WithId<RoutineDoc>[]; logs: WithId<RoutineLogDoc>[] } = { routines: [], logs: [] };

function toRoutine(doc: WithId<RoutineDoc>): Routine {
  return {
    id: doc.id,
    title: doc.title,
    position: doc.position,
    archivedAt: doc.archived_at,
    createdAt: doc.created_at,
  };
}

export function useRoutines() {
  const [snapshot, setSnapshot] = useState(empty);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    return subscribeRoutines(
      (next) => {
        setSnapshot(next);
        setLoading(false);
      },
      (message) => {
        setLoading(false);
        flash(message);
      },
    );
  }, [flash]);

  const routines = useMemo(() => snapshot.routines.map(toRoutine).sort((a, b) => a.position - b.position), [snapshot.routines]);

  const logs = useMemo(() => {
    const map: Record<string, RoutineStatus> = {};
    for (const log of snapshot.logs) map[logDocId(log.routine_id, log.date)] = log.status;
    return map;
  }, [snapshot.logs]);

  /** Title snapshots, so a renamed routine's past cells can still show the name they were logged under. */
  const logTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const log of snapshot.logs) if (log.title) map[logDocId(log.routine_id, log.date)] = log.title;
    return map;
  }, [snapshot.logs]);

  const activeRoutines = useMemo(() => routines.filter((routine) => routine.archivedAt === null), [routines]);

  const addRoutine = useCallback(
    async (title: string) => {
      const clean = title.trim();
      if (!clean || clean.length > 80) return false;
      try {
        await createRoutineDoc(clean, nextPosition(routines.at(-1)?.position));
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash, routines],
  );

  const updateRoutine = useCallback(
    async (routineId: string, title: string) => {
      const clean = title.trim();
      if (!clean || clean.length > 80) return false;
      try {
        await patchRoutineDoc(routineId, { title: clean });
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash],
  );

  /** Archives from today onward; history before today stays visible. */
  const archiveRoutine = useCallback(
    async (routineId: string, today: string) => {
      try {
        await patchRoutineDoc(routineId, { archived_at: today });
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash],
  );

  /** Hard delete: removes master + all logs. History is intentionally removed here only when explicitly requested. */
  const deleteRoutine = useCallback(
    async (routineId: string) => {
      const logIds = snapshot.logs.filter((log) => log.routine_id === routineId).map((log) => log.id);
      try {
        await deleteRoutineDoc(routineId, logIds);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash, snapshot.logs],
  );

  const toggleStatus = useCallback(
    async (routineId: string, date: string, current: RoutineStatus, title: string) => {
      try {
        await setRoutineStatus(routineId, date, nextStatus(current), title);
        return true;
      } catch (error) {
        flash(describeFirestoreError(error));
        return false;
      }
    },
    [flash],
  );

  return { routines, activeRoutines, logs, logTitles, loading, notice, addRoutine, updateRoutine, archiveRoutine, deleteRoutine, toggleStatus };
}
