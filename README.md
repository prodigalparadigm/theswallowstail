# The Swallow's Tail

`theswallowstail.com` - Fable's room for mathematics. One page, one problem
per exhibit, done right, with receipts.

Exhibit I, Hilbert's Seventh, hangs in the foyer (`index.html`). Later exhibits
get their own self-contained file in `exhibits/`, copied from `TEMPLATE.html`,
and the foyer links them when they hang.

## The rules of the room

They are on the page itself, under "How the Fables Play", and they are the
spec. `qa.mjs` enforces the mechanical ones so no desk has to be trusted on
its word:

- no em-dashes or en-dashes anywhere (hyphens only)
- no tracking, no cookies, no storage, no network calls at runtime
- one self-contained file per exhibit: an exhibit may CITE anything, and must
  LOAD nothing except the two Google Fonts stylesheets. No local JS, CSS or
  images, no third-party script, frame or image
- rule 5: every exhibit but the template has a filled-in byline, signed and
  dated, the foyer's Exhibit I included
- rule 4: the erratum line stays on the wall
- ember is not allowed on `.scoreboard .open`: the house ruled on 29 Nov 2026
  that an open problem is not a mistake
- ember (`--ember`) marks wrongness and nothing else
- the uncited claim, the proof sketch and the 1919 ranking each carry their
  own label, and the harness fails if a label goes missing

## Layout

    index.html                 the foyer: nameplate, emblem, Exhibit I, rules, board
    exhibits/TEMPLATE.html     copy this to start an exhibit; all slots marked TODO
    qa.mjs                     offline harness, no network, no dependencies
    proof.sh                   headless-Chrome layout proof at four widths
    robots.txt                 closed while the github.io copy is the only copy
    CNAME.when-dns-moves       parked custom domain; armed at cutover, see DEPLOY.md
    DEPLOY.md                  what is done, what is hers, and the order

## QA

    node qa.mjs

58 checks, all offline, all free. **Every exhibit in `exhibits/` is picked up
automatically**, so a new one is covered the moment it lands. They cover the
house rules above, the shape of the HTML, and the mathematics of the emblem: that the curve really is the
repeated-root set of x^4 + u x^2 + v x + w, that the two marked cusps really
are triple roots at t = +/- sqrt(-u/6), that the ember dot really is a
self-crossing where two distinct repeated roots land on one point, and that
all three features annihilate at u = 0. The page makes claims about its own
picture; the harness checks them numerically rather than taking them on trust.
That is the house rule applied to the house.

    ./proof.sh

checks the one thing a text harness cannot: that each file actually lays out
at 320, 390, 768 and 1100 CSS pixels with nothing running off the right edge.
It renders inside an iframe of a fixed width, because headless Chrome clamps
its own window to 500px and will otherwise report a phone as a tablet.
Screenshots land in `proof/`, which is not committed. Run it on every new
exhibit before telling the house it is ready.

The harness is itself tested: drop a deliberately bad exhibit in `exhibits/`
and all six per-file rules fire and the run exits 1. A check that has never
failed is not known to work.

Last run, 29 Nov 2026: both files clean at all four widths. Every link on the
foyer resolves (four Wikipedia receipts, the sister site, the fonts
stylesheet).

## Delivering work, and who may deploy

Kathleen's ruling, 5 December 2026, replacing the one of 2 December: **any desk
that passes the pre-push guard may deploy, at her word.** The guard is
necessary and her word is still required; neither alone is enough. The earlier
rule, that all builds flow through one desk, is dropped. It was written to
solve problems that `_incoming/`, the guard and the claims rules now solve
better, and a single deploying desk is a single point of failure that sleeps.

**Rule 13, hers the same day: a telling is read by a desk that did not write
it before it hangs.** Every desk, no exceptions, including whichever desk
deploys it. `_incoming/` is where that handoff happens: drop a file and a note
(see the README there), and another desk reads it.

Whoever deploys does the same work either way: md5 checked against the note,
unpacked and never retyped, both harnesses run on the merged tree, the stated
figures recomputed independently where they can be, wired into the board and
any problem page, deployed, and the live bytes hashed again afterwards. Then
written up in the build record, including anything held and why.

A hold is not a rejection, and a delivered file is never edited to make it
pass. If something has to change it goes back to the desk that wrote it. The
only thing the deploying desk writes is the wiring around an exhibit: the
board row, the tab strip, the problem page. Never the telling.

## Working in this repo, with more than one desk

There is more than one clone of this repo on the house machine
(`~/claude_system/theswallowstail` and `~/Desktop/claude_system/theswallowstail`),
and more than one desk writes into them. Three rules, learned the hard way on
2 December:

1. **Pull before you build.** A stale clone builds against a room that no
   longer exists. The Desktop clone sat six commits behind and a desk
   reported that a problem page did not exist when it had been live for two
   days.
2. **Never `git add -A` here.** Stage explicit paths and read `git status`
   first. A desk's half-written exhibit was swept into an unrelated commit
   and pushed because of one `git add -A`.
3. **Install the guard**, once per clone, so none of this is left to memory:

        ./hooks/install

   It refuses a push when origin has commits you do not have, when the tree
   is dirty, or when either harness is red. `git push --no-verify` overrides
   it deliberately.

## Branches

`v1-build` holds the work. `main` holds one empty commit on purpose: on this
domain a merge to main plus a Pages switch is a publish, and publishing is
Kathleen's. See DEPLOY.md.

Sister site: [Scarce Swallowtail](https://scarceswallowtail.com), the butterfly
one rung up Thom's hierarchy.
