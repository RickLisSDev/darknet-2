export const factions: { name: string; color: string; motto: string }[];
export const upgrades: { name: string; effect: string; price: number }[];
export function level(xp: number, unit: number): number;
export function channels(team: number): string[];
export function newWorld(): object;
export function transact(world: object, request: object): object;

export {districts} from "./city.mjs";