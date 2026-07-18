import { describe,expect,it } from 'vitest';import { GAME } from '@tankforge/shared';import { canDamage,clampToWorld } from './rules.js';
describe('combat and boundaries',()=>{
  it('blocks owner and team damage while allowing enemies and FFA opponents',()=>{expect(canDamage('a','none','a','none','ffa')).toBe(false);expect(canDamage('a','red','b','red','teams')).toBe(false);expect(canDamage('a','red','b','blue','teams')).toBe(true);expect(canDamage('a','none','b','none','ffa')).toBe(true);});
  it('clamps a tank entirely inside every world edge',()=>{expect(clampToWorld({x:-30,y:GAME.arena.height+40},25)).toEqual({x:25,y:GAME.arena.height-25});});
});
