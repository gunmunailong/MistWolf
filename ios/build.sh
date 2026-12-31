#!/bin/bash
# Build on macOS with the iPhoneOS SDK. A device build needs a matching signing identity and profile.
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*<title>[^0-9]*\([0-9.]*\) .*/\1/p' index.html)
test -n "$version"
app=build/ios/Payload/MistWolf.app
mkdir -p "$app"
cp index.html "$app/"
xcrun --sdk iphoneos clang -arch arm64 -miphoneos-version-min=16.0 -fobjc-arc -Os ios/main.m \
 -framework CoreGraphics -framework UIKit -framework Foundation -framework WebKit -o "$app/MistWolf"
for size in 120 152 167 180; do
 sips -z "$size" "$size" icon.png --out "$app/Icon$size.png" >/dev/null
done
python3 - "$app" "$version" <<'PY'
import os,sys,plistlib
app,v=sys.argv[1:]
info=dict(CFBundleName='MistWolf',CFBundleDisplayName='雾夜狼踪',CFBundleDevelopmentRegion='zh_CN',
 CFBundleExecutable='MistWolf',CFBundleVersion=v,CFBundleShortVersionString=v,
 CFBundleIdentifier=os.environ.get('BUNDLE_ID','com.gunmunailong.mistwolf'),
 CFBundleInfoDictionaryVersion='6.0',CFBundlePackageType='APPL',CFBundleSupportedPlatforms=['iPhoneOS'],
 UIDeviceFamily=[1,2],MinimumOSVersion='16.0',LSRequiresIPhoneOS=True,UIRequiredDeviceCapabilities=['arm64'],
 UILaunchScreen={},UIStatusBarStyle='UIStatusBarStyleLightContent',UIUserInterfaceStyle='Dark',
 UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight'],
 CFBundleIcons={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon120','Icon180']}})
info['CFBundleIcons~ipad']={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon152','Icon167']}}
with open(app+'/Info.plist','wb') as f:plistlib.dump(info,f)
PY
plutil -lint "$app/Info.plist"
test "$(lipo -archs "$app/MistWolf")" = arm64
suffix=-unsigned
if [[ -n "${SIGN_IDENTITY:-}" ]]; then
 cp "${PROFILE:?Specify a matching device profile}" "$app/embedded.mobileprovision"
 codesign -fs "$SIGN_IDENTITY" --entitlements "${ENTITLEMENTS:?Specify entitlements}" "$app"
 codesign --verify --strict "$app"
 suffix=
else
 rm -f "$app/embedded.mobileprovision"
 rm -rf "$app/_CodeSignature"
fi
cd build/ios
out="../MistWolf-$version$suffix.ipa"
rm -f "$out"
zip -qr "$out" Payload/MistWolf.app
unzip -tq "$out"
