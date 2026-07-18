import { describe,expect,it } from 'vitest';
import { leaderArrowPlacement } from './LeaderArrow.js';

describe('leader arrow placement',()=>{
  it('sits above an on-screen leader and points down at the tank',()=>{const marker=leaderArrowPlacement(120,80,1000,700,false);expect(marker).toEqual({x:620,y:382,rotation:Math.PI/2,inside:true});});
  it('clamps an off-screen leader to the viewport edge and points toward it',()=>{const marker=leaderArrowPlacement(2000,-1000,1000,700,false);expect(marker.inside).toBe(false);expect(marker.x).toBeLessThanOrEqual(922);expect(marker.y).toBeGreaterThanOrEqual(78);expect(marker.rotation).toBeCloseTo(Math.atan2(-1000,2000));});
  it('marks the local tank directly when the player is leading',()=>{expect(leaderArrowPlacement(0,0,1000,700,true)).toEqual({x:500,y:292,rotation:Math.PI/2,inside:true});});
});
