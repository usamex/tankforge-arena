import type { Vec2 } from './math.js';

export type GameMode = 'ffa' | 'teams';
export type Team = 'none' | 'red' | 'blue';
export type ShapeKind = 'square' | 'triangle' | 'pentagon';
export type StatKey = 'regen'|'maxHealth'|'bodyDamage'|'bulletSpeed'|'penetration'|'bulletDamage'|'reload'|'moveSpeed';
export type TankClass =
  | 'basic' | 'twin' | 'sniper' | 'machineGun' | 'flankGuard'
  | 'tripleShot' | 'twinFlank' | 'quadTank' | 'assassin' | 'overseer'
  | 'destroyer' | 'gunner' | 'triAngle' | 'triplet' | 'spreadShot'
  | 'tripleTwin' | 'octoTank' | 'ranger' | 'stalker' | 'overlord'
  | 'manager' | 'annihilator' | 'hybrid' | 'autoGunner' | 'streamliner'
  | 'booster' | 'fighter';

export interface PlayerView {
  id: string; name: string; position: Vec2; velocity: Vec2; aim: number; radius: number;
  health: number; maxHealth: number; level: number; xp: number; score: number; team: Team;
  tankClass: TankClass; stats: Record<StatKey, number>; statPoints: number; alive: boolean;
  protectedUntil: number; opacity: number; lastInputSeq: number; flashUntil:number;
}
export interface ProjectileView { id:string; position:Vec2; velocity:Vec2; radius:number; team:Team; ownerId:string; kind:'bullet'|'drone'; angle:number; health:number; spawnedAt:number }
export interface ShapeView { id:string; kind:ShapeKind; position:Vec2; velocity:Vec2; radius:number; health:number; maxHealth:number; rotation:number; flashUntil:number }
export interface ParticleView { id:string; position:Vec2; velocity:Vec2; color:string; expiresAt:number }
export interface LeaderboardEntry { id:string; name:string; score:number; team:Team; level:number }
export interface LeaderHint { id:string;name:string;position:Vec2;velocity:Vec2;team:Team }
export interface WorldSnapshot { tick:number; serverTime:number; selfId:string; players:PlayerView[]; projectiles:ProjectileView[]; shapes:ShapeView[]; particles:ParticleView[]; leaderboard:LeaderboardEntry[]; leader:LeaderHint|null; teamScores:{red:number;blue:number}; arena:{width:number;height:number}; pingNonce?:number }
export interface RoomInfo { id:string; mode:GameMode; players:number; capacity:number }
