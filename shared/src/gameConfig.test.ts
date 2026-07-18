import { describe,expect,it } from 'vitest';
import { GAME,STAT_KEYS,availableStatPoints,eligibleClasses,emptyStats,levelFromXp,statMultiplier,statValueLabel,totalXpForLevel,xpForLevel } from './index.js';

describe('progression curve',()=>{
  it('maps cumulative XP to every level boundary through level 45',()=>{for(let level=1;level<=GAME.maxLevel;level++){expect(levelFromXp(totalXpForLevel(level))).toBe(level);if(level<GAME.maxLevel)expect(levelFromXp(totalXpForLevel(level)+xpForLevel(level)-1)).toBe(level);}});
  it('awards at most 33 spendable points and subtracts allocations',()=>{const stats=emptyStats();expect(availableStatPoints(1,stats)).toBe(0);expect(availableStatPoints(45,stats)).toBe(33);stats.reload=7;stats.maxHealth=3;expect(availableStatPoints(45,stats)).toBe(23);});
});
describe('class tree',()=>{
  it('exposes only direct children at their required tier',()=>{expect(eligibleClasses('basic',14)).toEqual([]);expect(eligibleClasses('basic',15)).toEqual(['twin','sniper','machineGun','flankGuard']);expect(eligibleClasses('sniper',30)).toEqual(['assassin','overseer']);expect(eligibleClasses('sniper',45)).not.toContain('ranger');expect(eligibleClasses('assassin',45)).toEqual(['ranger','stalker']);});
});
describe('stat impact',()=>{it('changes the displayed and mechanical value at every allocated point',()=>{for(const stat of STAT_KEYS){const labels=Array.from({length:8},(_,points)=>statValueLabel(stat,points));expect(new Set(labels).size).toBe(8);expect(statMultiplier(stat,7)).toBeGreaterThan(statMultiplier(stat,0));}});});
