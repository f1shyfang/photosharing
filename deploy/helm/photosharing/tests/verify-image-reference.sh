#!/usr/bin/env sh
set -eu

chart_dir="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
repository="registry.digitalocean.com/photosharing-michael-feng/photosharing"
digest="sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"

digest_render="$(helm3 template photosharing "$chart_dir" --set image.repository="$repository" --set image.tag=ignored --set image.digest="$digest")"
printf '%s\n' "$digest_render" | grep -F "image: \"$repository@$digest\"" | wc -l | tr -d ' ' | grep -x 3

tag_render="$(helm3 template photosharing "$chart_dir" --set image.repository="$repository" --set image.tag=build-123 --set image.digest=)"
printf '%s\n' "$tag_render" | grep -F "image: \"$repository:build-123\"" | wc -l | tr -d ' ' | grep -x 3
