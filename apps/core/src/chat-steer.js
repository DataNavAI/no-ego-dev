// Only the server can resolve a browser turn to the authenticated gateway run.
export async function steerChat({turn,origin,key,prepared,send,preview}){
  const reject=()=>send(409,{error:{code:'steer_unavailable',message:'NED has stopped responding to this turn. Send your message again.'}});
  if(turn.followUps.length>=32)return reject();
  const parts=prepared.input;
  if(Array.isArray(parts)&&parts.some(part=>part.type!=='text')){
    return send(400,{error:{code:'invalid_attachment',message:'Images need a new reply. Stop this response or wait for it to finish, then send.'}});
  }
  const input=(Array.isArray(parts)?parts.map(part=>part.text).join('\n\n'):parts).trim();
  if(!input||input.length>64000)return send(400,{error:{code:'invalid_attachment',message:'Use a smaller document for a live reply.'}});
  const deadline=Date.now()+8000;
  while(turn.status==='pending'&&!turn.run&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50));
  if(!turn.run||turn.status!=='pending'||turn.stopAccepted||turn.stopPromise||turn.steering)return reject();
  const run=turn.run;
  turn.steering=(async()=>{
    const response=await fetch(origin+'/v1/runs/'+encodeURIComponent(run)+'/steer',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({input,redirect:true}),redirect:'error',signal:AbortSignal.timeout(8000)
    });
    if(!response.ok){await response.body?.cancel();return false;}
    const data=await response.json();
    if(data.run_id!==run||data.accepted!==true)throw new Error('Invalid steer receipt');
    prepared.consume();
    turn.followUps.push({input,preview:preview||'Follow-up with context'});
    return true;
  })();
  try{
    if(!await turn.steering)return reject();
    return send(200,{accepted:true});
  }finally{delete turn.steering;}
}
