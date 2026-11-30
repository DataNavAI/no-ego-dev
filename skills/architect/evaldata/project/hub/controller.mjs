// Frozen synthetic controller implementation contract, not deployment evidence.
export const reconciliation = {
  source:'PostgreSQL desiredState and pending operations',
  polling:true, runtime:'Kubernetes', tunnelBroker:'separate worker',
  ownership:'instance owner and immutable instance ID bind workload, PVC and tunnel',
  stop:'scale workload to zero; retain PVC',
  delete:'remove workload and tunnel; retain PVC unless explicit owner purge approval',
  error:'persist observed error and failed operation; retain last known state',
};
