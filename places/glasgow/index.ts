import json from './place.json' with { type: 'json' }; import type { Place } from '../place.ts';
export const place: Place = json;
export * as signs from './signs.ts'; export * as quarters from './quarters.ts'; export * as flight from './flight.ts'; export * as stands from './stands.ts'; export * as acts from './acts.ts';
