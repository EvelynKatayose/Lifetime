import {validDay,zone,dayInZone} from './care-model';
export type Exercise={id:string;name:string;equipment:string;sets:number;reps:string;restSeconds:number;done:number[]};
export type Workout={day:string;title:string;kind:'training'|'rest';notes:string;exercises:Exercise[];timeZone:string;updatedAt:string};
const bounded=(v:unknown,n:number,required=false)=>{if(typeof v!=='string'||v.length>n||required&&!v.trim())throw Error('Please check the workout details.');return v.trim();};
export function validateWorkout(input:unknown,now=new Date().toISOString()):Omit<Workout,'updatedAt'>{
 const b=input as Workout;if(!b||!validDay(b.day)||!['training','rest'].includes(b.kind)||!Array.isArray(b.exercises)||b.exercises.length>12)throw Error('Invalid workout.');
 const timeZone=zone(b.timeZone),today=dayInZone(now,timeZone),ids=new Set<string>();
 const exercises=b.exercises.map(e=>{if(!e||typeof e.id!=='string'||!/^ex-[\w-]{1,64}$/.test(e.id)||ids.has(e.id)||!Number.isInteger(e.sets)||e.sets<1||e.sets>8||!Number.isInteger(e.restSeconds)||e.restSeconds<0||e.restSeconds>600||!Array.isArray(e.done)||e.done.some(n=>!Number.isInteger(n)||n<0||n>=e.sets))throw Error('Invalid exercise or set.');ids.add(e.id);if(b.day>today&&e.done.length)throw Error('Future workouts cannot be checked off.');return {id:e.id,name:bounded(e.name,120,true),equipment:bounded(e.equipment,120),sets:e.sets,reps:bounded(e.reps,80,true),restSeconds:e.restSeconds,done:[...new Set(e.done)].sort()};});
 if(b.kind==='rest'&&exercises.length)throw Error('A rest day must not contain exercises.');
 return {day:b.day,title:bounded(b.title,120,true),kind:b.kind,notes:bounded(b.notes,1200),timeZone,exercises};
}
