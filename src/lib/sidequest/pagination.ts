export const DIRECTORY_PAGE_SIZE = 12;

export function getNextVisibleCount(current: number, total: number, step = DIRECTORY_PAGE_SIZE): number {
  return Math.min(total, current + step);
}
