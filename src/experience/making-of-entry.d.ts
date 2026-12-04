export const ADVENTURE_OPEN_KEY:string;
export function hasOpenedAdventure(storage?:Pick<Storage,'getItem'>):boolean;
export function rememberAdventureOpened(storage?:Pick<Storage,'setItem'>):boolean;
