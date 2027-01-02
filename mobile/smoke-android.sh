#!/bin/bash
# Installs the APK on a fresh emulator and signs in with the public demo traveller and checks the home, the tabs and Back. Used by CI (needs KVM).
#   smoke-android.sh app.apk screenshot-folder
set -uo pipefail
apk=$1; shots=$2; mkdir -p "$shots"
sdk=${ANDROID_HOME:?}; bin=$sdk/cmdline-tools/latest/bin; adb=$sdk/platform-tools/adb
image="system-images;android-35;google_apis;x86_64"
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
fail() { "$adb" exec-out screencap -p > "$shots/failed.png"; echo "::error::$1 | on screen: $(screen | grep -o 'text="[^"]\+"' | head -12 | tr '\n' ' ')"; "$adb" logcat -d | grep -E "AndroidRuntime|Capacitor|chromium" | tail -40; exit 1; }
screen() { "$adb" shell uiautomator dump /sdcard/w.xml > /dev/null 2>&1; "$adb" shell cat /sdcard/w.xml 2>/dev/null; }
wait_for() { for _ in $(seq 1 "$2"); do screen | grep -qE "$1" && return 0; sleep 3; done; return 1; }

sudo chmod 666 /dev/kvm
yes | "$bin/sdkmanager" "$image" emulator platform-tools > /dev/null 2>&1
echo no | "$bin/avdmanager" create avd -n travvy -k "$image" -d pixel_6 --force > /dev/null
"$sdk/emulator/emulator" -avd travvy -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > /tmp/emulator.log 2>&1 &
timeout 300 "$adb" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { tail -5 /tmp/emulator.log | sed 's/^/::error::/'; exit 1; }

"$adb" install -r "$apk" || fail "Install failed"
"$adb" shell am start -W -n com.travvy.app/.MainActivity
wait_for "Username or email" 60 || fail "The app did not open at sign-in"
"$adb" exec-out screencap -p > "$shots/sign-in.png"; echo "::notice::The app asks to sign in"
screen > /tmp/w.xml
read -r x y < <(python3 - <<'PY'
import re
m = [n for n in re.findall(r'<node [^>]*>', open('/tmp/w.xml').read()) if 'android.widget.EditText' in n]
b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', m[0]) if m else None
print(*((int(b[1]) + int(b[3])) // 2, (int(b[2]) + int(b[4])) // 2) if b else ('', ''))
PY
)
[ -n "${x:-}" ] || fail "No sign-in field"
"$adb" shell input tap "$x" "$y"; sleep 2
"$adb" shell input text asha; "$adb" shell input keyevent TAB; "$adb" shell input text 'Demo@1234'; "$adb" shell input keyevent ENTER
wait_for "Take me there" 20 || fail "Signing in did not open the app home"
"$adb" exec-out screencap -p > "$shots/home.png"; echo "::notice::Signing in opens the app home"
screen > /tmp/w.xml
# taps the middle of the Trips tab
read -r x y < <(python3 - <<'PY'
import re
m = re.findall(r'text="Trips"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', open('/tmp/w.xml').read())
print(*((int(m[-1][0]) + int(m[-1][2])) // 2, (int(m[-1][1]) + int(m[-1][3])) // 2) if m else ('', ''))
PY
)
[ -n "${x:-}" ] || fail "No Trips tab"
"$adb" shell input tap "$x" "$y"
wait_for "Upcoming" 15 || fail "The Trips tab did not open"
"$adb" exec-out screencap -p > "$shots/trips.png"
"$adb" shell input keyevent BACK
wait_for "Take me there" 10 || fail "Back did not return to the app home"
"$adb" shell input keyevent BACK; sleep 3
"$adb" shell dumpsys activity activities | grep -E "ResumedActivity" | grep -q com.travvy.app && fail "Back did not leave the app"
echo "::notice::Tabs and the back button work"
