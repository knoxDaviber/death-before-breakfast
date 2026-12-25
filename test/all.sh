#!/bin/bash
# all.sh name=query@WxH ... : run each test page at once, print the log, stop when all have finished
T=$(cd "$(dirname "$0")" && pwd); python3 $T/run_test.py 60 > $T/log.txt 2>&1 & S=$!; sleep 1; p=
for a in "$@"; do n=${a%%=*}; r=${a#*=}; $T/ff.sh "${r%@*}" $T/$n.png ${r#*@} & p="$p $!"; done
wait $p; kill $S; cat $T/log.txt
