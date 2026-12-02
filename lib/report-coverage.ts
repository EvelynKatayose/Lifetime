/** Presence is not a quality score. A real zero is still a recorded value. */
export function reportCoverage(data: Record<string, Record<string, unknown>[]>, notes: Record<string, unknown>[], from: string, to: string) {
 const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
 const days = [];
 for (let ms = Date.parse(from); ms <= Date.parse(to); ms += 86400000) {
  const day = new Date(ms).toISOString().slice(0, 10);
  const has = (resource: string, valid: (r: Record<string, unknown>) => boolean) => (data[resource] || []).some(r => r.day === day && valid(r));
  days.push({day,
   sleep: has('daily_sleep', r => finite(r.score) && Number(r.score) <= 100),
   readiness: has('daily_readiness', r => finite(r.score) && Number(r.score) <= 100),
   activity: has('daily_activity', r => finite(r.steps)),
   meals: notes.some(n => n.day === day && n.kind === 'meal'),
   weight: notes.some(n => n.day === day && finite(n.weight) && Number(n.weight) > 0)
  });
 }
 return days;
}
