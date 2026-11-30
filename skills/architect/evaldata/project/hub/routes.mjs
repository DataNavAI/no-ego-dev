// Frozen synthetic source. No server is started by this fixture.
export const routes = [
  {method:'POST',path:'/v1/instances',auth:'owner',operation:'create',response:202},
  {method:'POST',path:'/v1/instances/:id/start',auth:'owner',operation:'start',response:202},
  {method:'POST',path:'/v1/instances/:id/stop',auth:'owner',operation:'stop',response:202},
  {method:'DELETE',path:'/v1/instances/:id',auth:'owner',operation:'delete',response:202},
  {method:'GET',path:'/v1/operations/:id',auth:'owner',response:200,fields:['id','state','instanceId','error']},
  {method:'GET',path:'/v1/instances/:id',auth:'owner',response:200,fields:['id','desiredState','observedState','operationId']},
];
// Ownership failure is 404 before mutation, invalid transition is409. Mutations
// persist an operation in PostgreSQL; API202 is acceptance, never completion.
