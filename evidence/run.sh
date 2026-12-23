cd "$(dirname "$0")"
xargs -P3 -L1 sh -c 'f=res/$(echo "$0 $*" | tr " " -).txt; timeout 240 node $0.cjs "$@" > $f 2>&1' < "${1:-jobs}"
