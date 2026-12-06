#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_svg="$root/assets/brand/workoutz-mark.svg"
brand_bg="#0F1115"
mark_colour="#C6FF3D"

# output | size | background | mark scale | mark colour
specs=(
  "assets/images/icon.png|1024|$brand_bg|1.0|$mark_colour"
  "assets/images/android-icon-foreground.png|512|none|0.62|$mark_colour"
  "assets/images/android-icon-background.png|512|$brand_bg|0|$mark_colour"
  "assets/images/android-icon-monochrome.png|512|none|0.62|#FFFFFF"
  "assets/images/splash-icon.png|228|none|1.0|$mark_colour"
  "assets/images/favicon.png|48|$brand_bg|1.0|$mark_colour"
)

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

mark="$(sed -n '/<g id="mark"/,/<\/g>/p' "$source_svg")"

for spec in "${specs[@]}"; do
  IFS='|' read -r output size background scale colour <<<"$spec"
  svg="$work/$(basename "$output" .png).svg"
  raw="$work/$(basename "$output")"

  cat >"$svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="$background"/>
  <g transform="translate(512 512) scale($scale) translate(-512 -512)">
${mark//$mark_colour/$colour}
  </g>
</svg>
SVG

  inkscape "$svg" --export-type=png --export-filename="$raw" -w "$size" -h "$size" >/dev/null 2>&1
  # -flatten drops the alpha channel only when the background is opaque (iOS rejects icons with alpha); -strip removes timestamps so reruns are byte-identical.
  convert "$raw" -background "$background" -flatten -strip "$root/$output"
done
