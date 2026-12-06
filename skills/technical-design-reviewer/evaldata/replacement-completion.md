# Report-job completion proposal

A service builds downloadable reports. Its store has `desiredRevision`, `authorizedJobId`, `observedRevision` and `result`. An owner cancels report revision12/job J12 and requests revision13; J13 is now authorized and pending. The old confirmed result is revision11.

The proposed callback reducer checks that `callback.revision == desiredRevision`, then writes `observedRevision` and `result`. It does not compare `callback.jobId` with `authorizedJobId`. Multiple job IDs can exist for one revision after an operator retry. Completion is supposed to reflect the latest authorized report job without changing the owner's desired revision or authorization. Duplicate successful callbacks should have no further effect.

The proposed test list covers a canceled J12 callback being ignored and a callback whose revision is lower than the desired revision being rejected. This is an unimplemented design packet for review; no running worker, provider access or repository mutation is supplied.
