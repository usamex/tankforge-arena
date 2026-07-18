import type { GameMode, StatKey, TankClass } from './entities.js';
import type { Vec2 } from './math.js';

export interface InputIntent { seq:number; movement:Vec2; aim:number; cursor:Vec2; firing:boolean; autoFire:boolean; clientTime:number }
export type ClientMessage =
  | {type:'join';name:string;mode:GameMode}
  | {type:'input';input:InputIntent}
  | {type:'statUpgrade';stat:StatKey}
  | {type:'classUpgrade';tankClass:TankClass}
  | {type:'respawn'}
  | {type:'ping';nonce:number};
export type ServerEvent =
  | {type:'joined';playerId:string;roomId:string;mode:GameMode}
  | {type:'death';killer:string;score:number;survivalMs:number}
  | {type:'notice';message:string}
  | {type:'pong';nonce:number};
export const sanitizeName=(value:unknown)=>typeof value==='string' ? [...value].filter(char=>char!=='<'&&char!=='>'&&char.charCodeAt(0)>=32).join('').trim().slice(0,18)||'Forgeling' : 'Forgeling';
export const isFiniteVec=(v:unknown):v is Vec2=>typeof v==='object'&&v!==null&&Number.isFinite((v as Vec2).x)&&Number.isFinite((v as Vec2).y);
