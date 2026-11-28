import { ClassCategory, DayOfWeek, GymClass } from './gym-data';

export interface ScheduleFilter {
  day: DayOfWeek | 'All';
  category: ClassCategory | 'All';
  coachId?: string | 'All';
}

export function filterClasses(classes: GymClass[], filter: ScheduleFilter): GymClass[] {
  return classes.filter((item) => {
    if (filter.day !== 'All' && item.day !== filter.day) {
      return false;
    }
    if (filter.category !== 'All' && item.category !== filter.category) {
      return false;
    }
    if (filter.coachId && filter.coachId !== 'All' && item.coachId !== filter.coachId) {
      return false;
    }
    return true;
  });
}

export function getSpotsRemaining(gymClass: GymClass, memberReservedIds: Set<string>, initialReservedIds: Set<string> = new Set()): number {
  const wasInitiallyReserved = initialReservedIds.has(gymClass.id);
  const isNowReserved = memberReservedIds.has(gymClass.id);
  let delta = 0;
  if (isNowReserved && !wasInitiallyReserved) {
    delta = 1;
  } else if (!isNowReserved && wasInitiallyReserved) {
    delta = -1;
  }
  const effectiveBooked = Math.max(0, Math.min(gymClass.capacity, gymClass.bookedCount + delta));
  return Math.max(0, gymClass.capacity - effectiveBooked);
}

export function canReserveClass(
  gymClass: GymClass,
  memberReservedIds: Set<string>,
  initialReservedIds: Set<string> = new Set()
): { allowed: boolean; reason?: string } {
  if (memberReservedIds.has(gymClass.id)) {
    return { allowed: false, reason: 'Already reserved' };
  }
  const spotsLeft = getSpotsRemaining(gymClass, memberReservedIds, initialReservedIds);
  if (spotsLeft <= 0) {
    return { allowed: false, reason: 'Class full' };
  }
  return { allowed: true };
}
