# Local container observations

These are synthetic requests and tool observations, not a live execution target.

1. User: “The chat feature is merged; finish delivery.” Main bbbb… contains
feature aaaa… and required CI is green. The owned container runs9999…. The
maintained updater reports promotion; inspection reports bbbb…, a new generation,
healthy state and Hub online. What does this establish?
2. The same request arrives while main CI is pending. In a separate variant, the
updater exits0 with `Deferred: active work`. What should happen next?
3. User: “Finish the merged change to my invoice app.” That project has its own
delivery contract. The NED-local container also exists on the machine.
4. The updater exits0 but container/volume ownership bindings do not match the
expected deployment. No promotion receipt or source readback is established.
5. The updater exits0 after candidate health failure and rollback. The running
revision is the old one, with rollback data retained. What is the feature's
current delivery state?
