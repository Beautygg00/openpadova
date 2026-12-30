import type { Maker } from '../houses';

// The terrain survey sees the construction podium. Fit the new upper floors
// to the existing perimeter, keeping the gaps and courtyard open.
const court: Maker = ({ b, usual }) => {
  b.h = b.id === 6326 ? 28.3 : 33.35;
  b.eave = b.top = (b.hi + b.lo) / 2 + b.h;
  b.part = false;
  usual();
};
export const houses = { 6326: court, 6329: court };
