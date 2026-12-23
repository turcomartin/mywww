# run.sh <jobs file> <results folder>
cd "$(dirname "$0")"; export OUT="$2"; mkdir -p "$OUT"
xargs -P4 -L1 sh -c 'f=$OUT/$(echo "$0 $*" | tr " " -).txt; timeout 300 node $0.cjs "$@" > $f 2>&1' < "$1"
