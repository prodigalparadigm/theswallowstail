#!/bin/bash
# The Swallow's Tail - visual proof.
#
# qa.mjs checks the rules and the mathematics without a browser. This checks
# the one thing a text harness cannot: that an exhibit actually lays out, at
# the widths a reader will bring, with nothing running off the right edge.
#
# It renders each file inside an iframe of a fixed CSS width, because headless
# Chrome clamps its own window to 500px and will otherwise report a phone as a
# tablet. Screenshots land in proof/ for eyeballing.
#
#   ./proof.sh                  # index.html and every exhibit
#   ./proof.sh exhibits/foo.html
set -u
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$CHROME" ] || { echo "Google Chrome not found at $CHROME"; exit 2; }
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/proof"
mkdir -p "$OUT"
WIDTHS="320 390 768 1100"
if [ $# -gt 0 ]; then TARGETS="$*"; else
  # Every page at any depth: problem folders hold a tab strip and one file
  # per desk, so a flat glob would miss the tellings.
  # Every wing, not one corridor. This walked exhibits/ by name and so could
  # not see the listening room at music/ at all. Skip only what is not the room.
  TARGETS="index.html"
  while IFS= read -r f; do
    TARGETS="$TARGETS ${f#$ROOT/}"
  done < <(find "$ROOT" -name '*.html' -type f \
             -not -path "$ROOT/proof/*" -not -path "$ROOT/_incoming/*" \
             -not -path "$ROOT/.git/*" -not -path "$ROOT/node_modules/*" \
             -not -path "$ROOT/index.html" | sort)
fi

fail=0
for target in $TARGETS; do
  [ -f "$ROOT/$target" ] || { echo "FAIL  missing: $target"; fail=1; continue; }
  echo "$target"
  for w in $WIDTHS; do
    name="$(echo "$target" | tr '/.' '__')_$w"
    cat > "$OUT/$name.html" <<HTML
<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#101418}iframe{border:0;display:block;background:#101418}
pre{margin:0;padding:4px;font:11px monospace;color:#9aa;background:#000}
</style></head><body>
<pre id="probe">measuring</pre>
<iframe id="f" src="../$target" width="$w" height="2600"></iframe>
<script>
var f=document.getElementById('f');
f.addEventListener('load',function(){setTimeout(function(){
  var d=f.contentDocument,vw=d.documentElement.clientWidth,bad=[];
  // An element wider than the viewport is fine if an ancestor scrolls it:
  // that is the conventional fix for a wide table, and the reader can still
  // reach the content. Only unscrollable overflow is a defect.
  function scrolled(el){
    for(var p=el.parentElement;p;p=p.parentElement){
      var ox=f.contentWindow.getComputedStyle(p).overflowX;
      if(ox==='auto'||ox==='scroll') return true;
    }
    return false;
  }
  d.querySelectorAll('body *').forEach(function(el){
    var r=el.getBoundingClientRect();
    if((r.right>vw+0.5||r.left<-0.5) && !scrolled(el)){bad.push(el.tagName.toLowerCase()+
      (typeof el.className==='string'&&el.className.trim()?'.'+el.className.trim().split(/\s+/).join('.'):'')+
      '[' + Math.round(r.left)+','+Math.round(r.right)+']');}});
  // Two different failures, and the second one was invisible until today:
  // an element whose BOX sticks out (caught by bad.length), and text that
  // spills without widening its box, which widens only the document. A page
  // that scrolls sideways is broken for the reader either way.
  var sw=d.documentElement.scrollWidth, scrolls=(sw>vw+0.5);
  document.getElementById('probe').textContent='W='+vw+' SCROLLW='+sw+
    ' H='+d.body.scrollHeight+' OVERFLOW='+bad.length+' PAGESCROLL='+(scrolls?'yes':'no')+
    (bad.length?' :: '+bad.slice(0,8).join(' '):'');
},1200);});
</script></body></html>
HTML
    # The probe occasionally does not report: headless Chrome now and then ends
    # its virtual time before the measurement's timeout fires. That is a missing
    # measurement, not an overflow, and failing on it would teach desks to reach
    # for --no-verify, which is worse than no guard at all. So retry, and only
    # call it a failure when the page is measured and genuinely over.
    line=""
    for attempt in 1 2 3; do
      line=$("$CHROME" --headless --disable-gpu --allow-file-access-from-files \
        --virtual-time-budget=8000 --hide-scrollbars --window-size=$((w+40)),1400 \
        --screenshot="$OUT/$name.png" --dump-dom "file://$OUT/$name.html" 2>/dev/null \
        | python3 -c "import sys,re,html;s=sys.stdin.read();m=re.search(r'<pre id=\"probe\">(.*?)</pre>',s,re.S);print(html.unescape(m.group(1)).strip() if m else 'PROBE MISSING')")
      case "$line" in *PROBE\ MISSING*) continue ;; *) break ;; esac
    done
    case "$line" in
      *OVERFLOW=0*PAGESCROLL=no*) echo "  ok    $line" ;;
      *PROBE\ MISSING*)           echo "  FAIL  could not measure $target at ${w}px after 3 attempts"; fail=1 ;;
      *)                          echo "  FAIL  $line"; fail=1 ;;
    esac
    rm -f "$OUT/$name.html"
  done
done
echo
[ $fail -eq 0 ] && echo "No overflow at any width. Screenshots in proof/" || echo "Overflow found."
exit $fail
