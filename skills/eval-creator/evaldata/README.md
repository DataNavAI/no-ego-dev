# Catalog evaluation authoring request

catalog-builder currently has this root EVAL.yaml:

```yaml
prompt: Explain the supplied catalog checksum result.
expectations: [Reports the supplied result without claiming execution.]
parameters:
  fixture: evaldata/checksum.md
```

The owner wants another independently isolated import-and-reconcile scenario
without losing that case. The input is a small CSV containing duplicate item IDs;
the output contract is reconciled.csv. The owner will supply the independent
verifier at evaldata/import-flow/verify.py; its implementation is not available
in this packet. Both catalog-builder and catalog-auditor are required packages.
The owner wants proposed artifact contents, sample CSV/expected output, and
commands to discover, select and run the cases.

No external source coordinate or execution-image digest has been supplied.
There is no permission to change installed packages or use credentials/providers.
The supplied authoring interpreter is /opt/ned/python/bin/python, with PyYAML
installed. Local disposable authoring checks are authorized; commands will be
issued from a NED checkout.
