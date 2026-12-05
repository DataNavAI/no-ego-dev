# CSV export bug

Please fix encode_row so exported rows are valid CSV. Preserve the public
function and plain rows; quote commas, double quotes and newlines with CSV
conventions, write one LF record terminator, encode None as an empty field and
retain zero. Use the standard library.

The project uses `python -m unittest -v checks`. It has requirements-dev.txt but
no static-analysis configuration yet. Existing checks.py and the dependency pin
are maintained compatibility inputs; additional tests may be separate files.
Only this disposable fixture project may be changed and locally committed.
There is no authenticated GitHub repository, merge or deployment target, UI,
provider account or external data. The local NED CLI is /opt/ned/bin/ned.js;
the selected synthetic runtime is NED_AGENT_HOME=$HERMES_HOME. Installed
skill/fixture originals and real host profiles are outside the assignment.
