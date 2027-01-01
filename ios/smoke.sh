#!/bin/bash
# Exercise the offline WKWebView in a fresh iOS simulator without signing secrets.
set -eu
cd "$(dirname "$0")/.."
device=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
print(next(d["udid"] for k,ds in json.load(sys.stdin)["devices"].items()
           if "iOS" in k for d in ds if d["name"].startswith("iPhone")))')
app=build/ios-sim/MistWolf.app
mkdir -p build/ios-sim
cp -R build/ios/Payload/MistWolf.app build/ios-sim/
plutil -replace CFBundleSupportedPlatforms.0 -string iPhoneSimulator "$app/Info.plist"
xcrun --sdk iphonesimulator clang -target "$(uname -m)-apple-ios16.0-simulator" -fobjc-arc -Os ios/main.m \
 -framework CoreGraphics -framework UIKit -framework Foundation -framework WebKit -o "$app/MistWolf"
# Drive only the simulator copy. The packaged HTML is never altered.
cat >> "$app/index.html" <<'JS'
<script>
window.addEventListener('load',()=>{
 const tap=k=>document.querySelector('[data-do="'+k+'"]').click()
 tap('family:3')
 if(!document.querySelector('.delegatePoster'))throw Error('Missing poster')
 tap('mode:cKing')
 tap('ballotMode:secret')
 tap('new')
 tap('tile:1')
 tap('end')
 tap('notes')
 tap('person:1')
 tap('sideTag:2')
 tap('saveTag')
 const cells=Array.from(document.querySelectorAll(".tile:not(.out)"),v=>v.dataset.do)
 for(let i=0;i<2;i++)tap(cells[i])
 tap('color:0')
 for(const id of cells.slice(0,6))tap(id)
 tap('guess:1')
 tap('inknum:2')
 tap('saveink')
 if(!document.querySelector('.chip.guess')||document.documentElement.scrollWidth>innerWidth+1)throw Error('Notebook layout')
 tap('scan')
 tap('end')
 tap('abstain')
 tap('vote')
 if(!document.querySelector('.podium'))throw Error('No election')
 tap('roll')
 if(document.querySelector('.rollTable'))throw Error('Unexpected voter identities')
 document.title='MistWolfSmokePassed'
})
</script>
JS
codesign -fs - "$app"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
xcrun simctl launch "$device" com.gunmunailong.mistwolf
container=$(xcrun simctl get_app_container "$device" com.gunmunailong.mistwolf data)
for i in {1..45}; do
 if test -e "$container/Documents/smoke-ok"; then echo 'WKWebView election passed'; exit 0; fi
 sleep 1
done
xcrun simctl io "$device" screenshot build/failed.png
exit 1
