import { DateTime } from "luxon";

/**
 * Check whether a given instant (or "now") is inside quiet hours for a user's timezone.
 * Quiet hours: allowed sending window 08:00-20:00 local. Outside that -> quiet.
 */
export function isQuietHoursForZone(zone: string, at: Date = new Date(), bypassInDemo = false): boolean {
  // Bypass if env ACCELERATE_MODE true and bypassInDemo true
  if (process.env.ACCELERATE_MODE === "true" && bypassInDemo) return false;

  const dt = DateTime.fromJSDate(at, { zone });
  const hour = dt.hour;
  return hour < 8 || hour >= 20;
}

/**
 * Return next allowed send time (08:00 local next day or today if already before 08:00).
 */
export function nextAllowedSendTime(zone: string, fromDate: Date = new Date()): Date {
  const dt = DateTime.fromJSDate(fromDate, { zone });
  const todayAtEight = dt.set({ hour: 8, minute: 0, second: 0, millisecond: 0 });
  if (dt < todayAtEight) return todayAtEight.toJSDate();
  // else return tomorrow 08:00
  return dt.plus({ days: 1 }).set({ hour: 8, minute: 0, second: 0, millisecond: 0 }).toJSDate();
}

/**
 * Simple exponential backoff: baseSeconds * 2^attempts capped at maxSeconds (demo mode shorter)
 */
export function calcBackoffSeconds(attempts: number) {
  const base = process.env.ACCELERATE_MODE === "true" ? 1 : 60; // demo base 1s, prod 60s
  const max = process.env.ACCELERATE_MODE === "true" ? 5 : 60 * 60; // demo max 5s, prod 1h
  const val = base * Math.pow(2, attempts);
  return Math.min(val, max);
}
