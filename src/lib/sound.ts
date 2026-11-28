let context: AudioContext | null = null;

/**
 * Soft two-note tick when a task is completed.
 * Synthesised with Web Audio so there is no asset to load; failures are ignored
 * because the sound is a nicety and must never block completing a task.
 */
export function playCompleteSound(): void {
  try {
    const Ctor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    context ??= new Ctor();
    if (context.state === "suspended") void context.resume();
    const start = context.currentTime;

    for (const [frequency, offset, duration] of [
      [880, 0, 0.08],
      [1320, 0.06, 0.12],
    ] as const) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start + offset);
      gain.gain.exponentialRampToValueAtTime(0.1, start + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start + offset);
      oscillator.stop(start + offset + duration);
    }
  } catch {
    // Audio is optional; ignore autoplay or codec failures.
  }
}
