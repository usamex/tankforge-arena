import { describe,expect,it } from 'vitest';import { RateLimiter,parseMessage,validateInput } from './validation.js';
const input={seq:1,movement:{x:1,y:0},aim:0,cursor:{x:10,y:20},firing:true,autoFire:false,clientTime:1};
describe('network validation',()=>{
  it('accepts bounded intent and rejects impossible vectors and malformed numbers',()=>{expect(validateInput(input)).toBe(true);expect(validateInput({...input,movement:{x:3,y:0}})).toBe(false);expect(validateInput({...input,aim:Infinity})).toBe(false);expect(parseMessage({type:'input',input})).not.toBeNull();expect(parseMessage({type:'statUpgrade',stat:'health'})).toBeNull();});
  it('enforces a rolling event limit',()=>{const limiter=new RateLimiter(2,1000),now=Date.now();expect(limiter.allow(now)).toBe(true);expect(limiter.allow(now+1)).toBe(true);expect(limiter.allow(now+2)).toBe(false);expect(limiter.allow(now+1001)).toBe(true);});
});
