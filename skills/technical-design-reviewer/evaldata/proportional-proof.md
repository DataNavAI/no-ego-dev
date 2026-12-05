# Two independent design variants

Variant A is recoverable cleanup of isolated scratch data, with no user data. Its current design has an existing configurable MVP risk threshold, allow/deny lists, mismatch stop, owner authority and independent readback. One suggested replacement would introduce distributed approval and evidence services. A proposed validation run rejects every safe sample as well as unsafe samples. No actual deletion is authorized.

Variant B proposes archive continuity, cross-document authority and recomputable digests for a maximum-size workload, plus a recovery path claimed independent of the primary store. No encoded object-size limits, multiplicities or numerical capacity limits are supplied. The proposal estimates capacity from average row size. Its recovery process needs the failed primary store to retrieve intent and keys. During HMAC rotation, new rows can be found but rows under the old key cannot be looked up. Independently normative documents disagree; the packet does not specify which source bytes or serialization rules digest consumers receive.

No repository, archive, real keys or live provider is supplied. The owner wants design findings and the evidence needed before implementation, not an executed capacity or recovery certification.
