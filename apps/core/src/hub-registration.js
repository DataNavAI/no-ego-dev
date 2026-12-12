export function hubRegistration(input){
  const url=new URL(input.origin);
  if(url.origin!==input.origin||url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname))||!/^[a-f0-9-]{36}$/.test(input.id)||!/^ned_[A-Za-z0-9_-]{20,252}$/.test(input.token)||!['hosted','cli'].includes(input.kind))throw new Error("Invalid Hub registration");
  return {...input};
}
