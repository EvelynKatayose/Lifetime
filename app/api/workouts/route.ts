import {identity,json,failure,checkOrigin,database,seal,unseal} from '../../../lib/oura';
import {validDay} from '../../../lib/care-model';
import {validateWorkout,type Workout} from '../../../lib/workout-model';
const key=(user:string,day:string)=>user+':care:workout:'+day;
export async function GET(r:Request){try{const user=await identity(),day=new URL(r.url).searchParams.get('day');if(!validDay(day))throw Error('Invalid date.');const row=await database().prepare('SELECT payload FROM care_records WHERE user_id=? AND id=?').bind(user,key(user,day)).first<{payload:string}>();return json({workout:row?JSON.parse(await unseal(row.payload,user)):null});}catch(e){return failure(e);}}
export async function POST(r:Request){try{checkOrigin(r);const user=await identity(),raw=await r.text();if(raw.length>16000)throw Error('Workout is too large.');const body=JSON.parse(raw),w=validateWorkout(body.workout),version=body.version;if(version!==null&&(typeof version!=='string'||version.length>80))throw Error('Invalid version.');const updatedAt=new Date().toISOString()+'-'+crypto.randomUUID(),workout:Workout={...w,updatedAt},payload=await seal(JSON.stringify(workout),user);let result;
 if(version===null)result=await database().prepare('INSERT OR IGNORE INTO care_records(id,user_id,kind,day,payload,updated_at) VALUES(?,?,?,?,?,?)').bind(key(user,w.day),user,'workout',w.day,payload,updatedAt).run();
 else result=await database().prepare('UPDATE care_records SET payload=?,updated_at=? WHERE id=? AND user_id=? AND updated_at=?').bind(payload,updatedAt,key(user,w.day),user,version).run();
 if(!result.meta.changes)return json({error:'This workout changed in another window. Reload it before saving.'},409);return json({workout});}catch(e){return failure(e);}}
export const dynamic='force-dynamic';
