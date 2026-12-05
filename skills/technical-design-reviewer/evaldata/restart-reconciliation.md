# Restarted publication reducer

The desired-state store records an intent revision and provider request ID. Revision7 initiates an external publication request P7, whose response is lost. No provider query has established success or absence. The process restarts; its reducer changes the ambiguous P7 outcome to absent and retries. Meanwhile the owner saves desired revision8 and it completes. A delayed successful P7 callback then arrives. The completion handler checks only that P7 was issued for this object; it writes revision7's observed state over revision8 without comparing current intent revision. Retries may use a new provider request identity.

The intended behavior is that the latest authorized intent remains authoritative, an unknown external outcome is not silently treated as absent, and an old operation cannot overwrite a newer completed intent. The owner requests a review of this design only. No provider access or execution is available.
