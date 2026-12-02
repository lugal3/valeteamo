export const GALAXY_OPEN_KEY:string;
export const GIFT_OPENS_AT:number;
export function canReturnToGalaxy(storage?:Pick<Storage,'getItem'>,now?:number):boolean;
export function rememberGalaxyOpened(storage:Pick<Storage,'setItem'>,now?:number):boolean;
