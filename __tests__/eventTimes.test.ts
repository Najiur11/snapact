import { eventTimes } from '@/features/actions/eventTimes';

describe('eventTimes', () => {
  it('uses a one-hour default length', () => {
    const r = eventTimes({ startDate: '2026-12-28', startTime: '09:00', endDate: null, endTime: null });
    expect(r.allDay).toBe(false);
    expect(new Date(r.begin!).getHours()).toBe(9);
    expect(r.end! - r.begin!).toBe(60 * 60 * 1000);
  });
  it('uses the end time when it is after the start', () => {
    const r = eventTimes({ startDate: '2026-12-28', startTime: '09:00', endDate: null, endTime: '17:30' });
    expect(new Date(r.end!).getHours()).toBe(17);
  });
  it('makes an all-day event when there is no time', () => {
    const r = eventTimes({ startDate: '2026-12-28', startTime: null, endDate: null, endTime: null });
    expect(r.allDay).toBe(true);
    expect(r.end! - r.begin!).toBeGreaterThanOrEqual(23 * 60 * 60 * 1000);
  });
  it('returns no times for a missing or bad date', () => {
    expect(eventTimes({ startDate: null, startTime: '09:00', endDate: null, endTime: null }).begin).toBeUndefined();
    expect(eventTimes({ startDate: 'next friday', startTime: null, endDate: null, endTime: null }).begin).toBeUndefined();
  });
});
