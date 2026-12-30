export const TURNS = 31, NEVER = TURNS, turn = (k: number) => .02 + k * .029,   before = (night: number) => Math.max(0, Math.min(TURNS - 1, Math.floor((night - .09) / .029)));
export const RUN = 12;
