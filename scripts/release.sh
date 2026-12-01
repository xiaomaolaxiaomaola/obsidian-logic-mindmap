#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: ./scripts/release.sh <version> [commit message]"
  echo "Example: ./scripts/release.sh 2.0.2 'Improve mindmap layout'"
  exit 1
fi

VER="${1#v}"
MSG="${2:-Release v${VER}}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

# 1. Sync src/main.ts -> main.js and verify syntax
cp src/main.ts main.js
diff -u src/main.ts main.js
if [ -x /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc ]; then
  /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc \
    -e "new Function(read('main.js')); print('SYNTAX_OK');"
fi

# 2. Bump version in manifest.json, package.json, versions.json
python3 - "$VER" <<'EOF'
import json, sys
ver = sys.argv[1]
for fname in ("manifest.json", "package.json"):
    with open(fname, "r", encoding="utf-8") as f:
        data = json.load(f)
    data["version"] = ver
    with open(fname, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

with open("manifest.json", "r", encoding="utf-8") as f:
    min_app = json.load(f).get("minAppVersion", "1.0.0")
with open("versions.json", "r", encoding="utf-8") as f:
    vers = json.load(f)
vers[ver] = min_app
with open("versions.json", "w", encoding="utf-8") as f:
    json.dump(vers, f, indent=2, ensure_ascii=False)
    f.write("\n")
EOF

# 3. Safety check: ensure data.json is never staged
if git ls-files --error-unmatch data.json >/dev/null 2>&1; then
  echo "ERROR: data.json is tracked by git! Aborting."
  exit 1
fi

# 4. Commit, tag, and push (GitHub Actions automatically builds the Release with assets)
git add -A
git commit -m "$MSG"
git tag "$VER"
git push origin main
git push origin "$VER"

echo "Released v${VER}! GitHub Actions is publishing the release assets."
