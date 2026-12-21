import {readWorkspace} from './work.js';
import {createProjectReader} from './projects.js';
import {openNedDatabaseReadOnly,resolveDatabasePath} from '../../../src/database.js';
const statuses=new Set(['planned','ready','working','blocked','done']);
export function readActivity(databasePath=resolveDatabasePath(),projectId,limit=1){
  let database;
  try{
    database=openNedDatabaseReadOnly({databasePath});
    if(!database.prepare('SELECT id FROM ned_projects WHERE id=?').get(projectId))throw new Error('Unavailable');
    const updates=[];
    for(const types of [['goal','subgoal'],['task','issue']]){
      const rows=database.prepare('SELECT e.item_id,e.sequence,e.created_at,CASE WHEN length(e.value)<=65536 THEN e.value END AS value FROM ned_task_events e JOIN ned_work_items w ON w.project_id=e.project_id AND w.id=e.item_id WHERE e.project_id=? AND w.type IN (?,?) GROUP BY e.item_id HAVING e.sequence=MAX(e.sequence) ORDER BY e.sequence DESC LIMIT ?').all(projectId,...types,limit);
      const seen=new Set();
      for(const row of rows){
        if(seen.has(row.item_id))continue;
        seen.add(row.item_id);
        const value=JSON.parse(row.value);
        if(!value||value.projectId!==projectId||value.id!==row.item_id||!types.includes(value.type)||typeof value.title!=='string'||!value.title.trim()||value.title.length>1000||!statuses.has(value.status)||!Number.isFinite(Date.parse(row.created_at)))throw new Error('Unavailable');
        updates.push({itemId:row.item_id,kind:types[0],title:value.title,status:value.status,time:row.created_at,sequence:row.sequence});
      }
    }
    return {projectId,updates};
  }finally{database?.close();}
}
export function createActivityStreams(databasePath,executionRevision){
  const streams=new Map();
  function start(projectId){
    const clients=new Map();
    let data,revision,checking=false;
    function send(snapshot){
      data=JSON.stringify(snapshot);
      for(const [res,previous] of clients){
        clients.set(res,data);
        if(!res.write(previous===data?': heartbeat\n\n':`data: ${data}\n\n`))remove(res);
      }
    }
    function read(){
      try{
        if(projectId!==null)return readActivity(databasePath,projectId);
        return {...readWorkspace(databasePath),...createProjectReader({databasePath}).list(),executionRevision:revision};
      }catch{return {projectId,error:'unavailable'};}
    }
    async function check(projects){
      checking=true;
      try{
        const next=await executionRevision(projects);
        if(next!==revision&&clients.size){revision=next;send(read());}
      }catch{
        // The workspace can continue streaming task events while execution evidence is unavailable.
      }finally{checking=false;}
    }
    function publish(){
      const snapshot=read();
      send(snapshot);
      if(projectId===null&&snapshot.projects&&clients.size&&!checking)void check(snapshot.projects);
    }
    function remove(res){
      if(!clients.delete(res))return;
      res.end();
      if(!clients.size){clearInterval(timer);streams.delete(projectId);}
    }
    function add(res){
      clients.set(res,data);
      res.once('close',()=>remove(res));
      if(data!==undefined){
        if(!res.write(`data: ${data}\n\n`))remove(res);
      }else publish();
    }
    const timer=setInterval(publish,1000);timer.unref();
    return {add,close(){for(const res of clients.keys())remove(res);}};
  }
  return {
    handle(req,res,projectId){
      res.writeHead(200,{'content-type':'text/event-stream; charset=utf-8','cache-control':'no-store','x-accel-buffering':'no'});
      res.flushHeaders();
      if(!streams.has(projectId))streams.set(projectId,start(projectId));
      streams.get(projectId).add(res);
    },
    close(){for(const stream of streams.values())stream.close();},
  };
}
