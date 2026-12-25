#!/bin/bash
# ff.sh page?query out.png WxH : open a test page in a throwaway headless Firefox
D=$(mktemp -d "$(cd "$(dirname "$0")/.." && pwd)/.ff.XXXX")
timeout ${4:-50} firefox --headless --no-remote --profile "$D" --window-size $3 --screenshot "$2" "http://127.0.0.1:$TP/test/$1" >/dev/null 2>&1; [ -n "$D" ] && rm -rf "$D"
