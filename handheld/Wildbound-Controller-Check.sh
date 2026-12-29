#!/bin/sh
BASE="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec sh "$BASE/WildboundHandheld/launch.sh" controls
