mkdir -p out; P=com.perfectnations.app
adb install -r universal.apk
adb shell settings put global window_animation_scale 0
adb logcat -c
shot(){ adb exec-out screencap -p > out/$1.png; timeout 25 adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > out/$1.xml; echo "$1 $(adb shell pidof $P)"; }
tap(){ python3 - "$1" <<'E'
import re,sys,subprocess
x=open('/tmp/u.xml',encoding='utf-8',errors='replace').read(); want=sys.argv[1].lower()
c=[]
for n in re.findall(r'<node [^>]*>',x):
    t=(re.search(r' text="([^"]*)"',n) or [0,''])[1]; d=(re.search(r'content-desc="([^"]*)"',n) or [0,''])[1]
    b=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n)[1])))
    if want in (t+' '+d).lower() and b[2]>b[0]: c.append((len(t+d),-b[1],b))
if not c: print('NOT FOUND',want); sys.exit()
b=sorted(c)[0][2]; subprocess.run(['adb','shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2)]); print('tapped',want,b)
E
}
ui(){ timeout 25 adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > /tmp/u.xml; }
adb shell am start -W -n $(adb shell cmd package resolve-activity --brief $P | tail -1 | tr -d '\r')
sleep 4; shot 00-opening; sleep 22; shot 01-deals
adb shell input swipe 540 1800 540 500 400; sleep 5; shot 02-deals-scrolled
adb shell input swipe 900 1300 150 1300 250; sleep 3; shot 03-slide-2
for t in Community Nations Courses Messages; do ui; tap "$t"; sleep 9; shot 1-$t; done
for u in nation/kenya landmark/ifc-forests-bond events sign-in course/innovative-development-finance-instruments; do adb shell am start -W -a android.intent.action.VIEW -d "perfectnations://$u" $P >/dev/null; sleep 10; shot 2-$(echo $u | tr / -); done
adb shell am start -a android.intent.action.VIEW -d "perfectnations:///" $P >/dev/null; sleep 9; ui; tap "Search deals"; sleep 2; adb shell input text "Kenya"; adb shell input keyevent 66; sleep 10; shot 3-search-kenya
adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 5; shot 4-reopened
adb logcat -d > out/logcat.txt
echo CRASHES; grep -E "FATAL EXCEPTION|ANR in $P|Fatal signal|ReactNativeJS.*(Error|error)" out/logcat.txt | head -30
adb shell dumpsys package $P | grep -E "versionCode|versionName|targetSdk|permission\." | sort -u | head -30
