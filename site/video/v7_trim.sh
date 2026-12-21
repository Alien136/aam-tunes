set -e
cd /home/claude/meet
EN="between(t,0,7.6)+between(t,12.15,16.2)+between(t,20.0,22.1)+between(t,26.6,39.9)+between(t,44.5,49.9)+between(t,67.95,73.85)"
FIX="[0:v]split=3[a][b][c];[b]crop=1902:1070:0:8,scale=1920:1080:flags=lanczos,setsar=1[bt];[c]crop=1848:1040:24:0,scale=1920:1080:flags=lanczos,setsar=1[ct];[a][bt]overlay=enable='$EN'[m];[m][ct]overlay=enable='between(t,59.45,61.3)'"
A="-af afade=t=out:st=77.75:d=0.5,apad=whole_dur=80.4"
for cap in captions none; do
  if [ $cap = captions ]; then FC="$FIX,ass=meet_alex_captions.ass[v]"; OUT="v6/meet-alex-v7.mp4"; else FC="$FIX[v]"; OUT="v6/meet-alex-v7-nocap.mp4"; fi
  ffmpeg -v error -y -i v6/master.mp4 -filter_complex "$FC" -map "[v]" -c:v libx264 -preset veryfast -b:v 2200k -pass 1 -passlogfile v6/pl7 -an -f mp4 /dev/null
  ffmpeg -v error -y -i v6/master.mp4 -i final_audio.wav -filter_complex "$FC" -map "[v]" -map 1:a $A -c:v libx264 -preset veryfast -b:v 2200k -pass 2 -passlogfile v6/pl7 -c:a aac -b:a 160k -t 80.4 -movflags +faststart $OUT
done
echo DONE
