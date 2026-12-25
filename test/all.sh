#!/bin/bash
# all.sh name=query@W,H ... : run each test page at once, print the log, stop when all have finished. Several may run side by side.
T=$(cd "$(dirname "$0")" && pwd); L=$(mktemp "$T/.log.XXXX")
export TP=$(python3 -c "import socket
while 1:
    a,b=socket.socket(),socket.socket(); a.bind(('127.0.0.1',0)); n=a.getsockname()[1]
    try: b.bind(('127.0.0.1',n+1)); print(n); break
    except (OSError,OverflowError): pass")
python3 "$T/run_test.py" 60 $TP > "$L" 2>&1 & S=$!; sleep 1; p=
for a in "$@"; do n=${a%%=*}; r=${a#*=}; "$T/ff.sh" "${r%@*}" "$T/$n.png" "${r#*@}" & p="$p $!"; done
wait $p; kill $S; cat "$L"; rm -f "$L"
