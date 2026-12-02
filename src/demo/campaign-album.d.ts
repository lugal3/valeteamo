export type EndingId='escape'|'captured'|'vip';
export type AlbumPhoto={id:string;title:string;image:string};
export type CampaignAlbum={version:1;endings:EndingId[];photos:AlbumPhoto[]};
export const ALBUM_KEY:string;
export const ENDINGS:readonly EndingId[];
export function parseAlbum(raw:string|null):CampaignAlbum;
export function openCampaignAlbum(storage?:Pick<Storage,'getItem'|'setItem'>):{read():CampaignAlbum;ending(id:EndingId):boolean;photo(id:string,title:string,image:string):boolean}|undefined;
export function albumThumbnail(source:HTMLCanvasElement|HTMLImageElement):string;
