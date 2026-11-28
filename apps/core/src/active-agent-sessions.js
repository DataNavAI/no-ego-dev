import {existsSync} from 'node:fs';
import {openNedDatabaseReadOnly} from '../../../src/database.js';

const activeStates=new Set(['running','stopping','waiting_for_approval']);
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(id);
const maxRunLookups=16;

function runBindings(databasePath){
  if(!databasePath||!existsSync(databasePath))return [];
  const db=openNedDatabaseReadOnly({databasePath});
  try{
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ned_core_attempts'").get())return [];
    return db.prepare(`
      SELECT session_id AS sessionId,run_id AS runId,gateway_identity AS identity,
        admission_sent_at AS startedAt
      FROM ned_core_attempts
      WHERE run_id IS NOT NULL AND session_id IS NOT NULL
        AND state NOT IN ('succeeded','failed','cancelled')
      ORDER BY updated_at DESC,id LIMIT ?
    `).all(maxRunLookups);
  }finally{db.close();}
}

export async function readActiveAgentSessions(gateway,databasePath,chatSessions){
  const activity=await gateway.activity();
  const sessions=new Map();
  if(activity.busy){
    for(const session of chatSessions())sessions.set(session.sessionId,session);
    const bindings=runBindings(databasePath);
    for(let offset=0;offset<bindings.length;offset+=4){
      await Promise.all(bindings.slice(offset,offset+4).map(async binding=>{
        const {runId,sessionId,identity,startedAt}=binding;
        if(!validId(sessionId)||!validId(runId)||!identity)return;
        const run=await gateway.getRun(runId,identity).catch(()=>null);
        if(run?.session_id!==sessionId||!activeStates.has(run.status))return;
        sessions.set(sessionId,{sessionId,state:run.status,source:'task',startedAt});
      }));
    }
  }
  // Hermes can count platform turns, delegated agents and direct API work
  // without exposing their session IDs to NED. Never infer idle from the list.
  return {sessions:[...sessions.values()],activity,hasUnidentifiedActivity:
    activity.gatewayAgents>sessions.size||activity.activeDelegations>0||activity.apiRuns>sessions.size||
    activity.busy&&sessions.size===0};
}
