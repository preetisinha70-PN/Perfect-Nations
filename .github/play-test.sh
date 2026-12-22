mkdir -p out; P=com.perfectnations.app
adb install -r universal.apk; adb logcat -c
shot(){ adb exec-out screencap -p > out/$1.png; echo "$1 $(adb shell pidof $P)"; }
t(){ adb shell input tap $1 $2; }
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 28; shot a-deals
t 810 1475; sleep 10; shot b-every-deal
t 270 2250; sleep 9; shot c-community
t 632 2250; sleep 9; shot d-nations
adb shell input swipe 540 1900 540 700 300; sleep 3; shot e-nations-scrolled
t 810 2250; sleep 9; shot f-courses
t 990 2250; sleep 9; shot g-messages
adb shell am start -W -a android.intent.action.VIEW -d "perfectnations://course/innovative-instruments" $P >/dev/null; sleep 12; shot h-course
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 20
t 270 1370; sleep 1; t 540 1645; sleep 2; adb shell input text Kenya; sleep 1; adb shell input keyevent 66; sleep 10; shot i-search-kenya
adb shell input swipe 540 1900 540 900 400; sleep 3; shot j-search-results; t 540 1300; sleep 8; shot k-tapped
adb shell am force-stop $P; adb shell svc wifi disable; adb shell svc data disable; sleep 4; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 18; shot l-no-internet
adb logcat -d > out/logcat.txt
echo CRASHES; grep -E "FATAL EXCEPTION|ANR in $P|Fatal signal|ReactNativeJS.*(Error|error)" out/logcat.txt | head -30
