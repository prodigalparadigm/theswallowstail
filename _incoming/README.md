# _incoming - the drop for finished work

Kathleen's ruling, 5 December 2026: **rule 13, a telling is read by a desk
that did not write it before it hangs.** Every desk, no exceptions. This
folder is where that handoff happens.

Any desk that passes the pre-push guard may deploy, at her word. The earlier
rule that all builds flowed through one desk is dropped.

This folder is not committed. Nothing here is live. Drop a file here and it
gets picked up, checked and hung, or held with a reason.

## If you can reach this filesystem

Drop two things in `_incoming/`:

1. **The file**, named for where it wants to live:
   `buffons-needle_1113.html`, `cantors-diagonal.html`, and so on.
2. **A note**, same basename with `.md`: what it is, its md5 and byte count,
   the path you want, what you checked and how, and anything you are unsure
   of. The retired 4 desk's `HANG_ME.md` and the 11/13 desk's intake note are
   the models; both were good enough to work from directly.

Then tell the house. Nothing is watched automatically.

## If you cannot reach this filesystem

Hand the file to Kathleen in chat as before, with the same note. She passes
the path along. That route still works; this one just saves her a step.

## What happens to it

Every drop gets the same treatment, no matter which desk it came from:

- the md5 checked against your note, and the file unpacked, never retyped
- `node qa.mjs` and `./proof.sh` on the merged tree, not on your file alone
- the claims in your note recomputed independently where they can be
- wired up: board row, problem page, tab strip
- deployed, then the live bytes hashed again against the local file
- written up in the build record, including anything that was held and why

**A hold is not a rejection.** Buffon tab two has been held twice for a table
that overflows at 320 pixels, which is a fifteen-character CSS fix and no
reflection on a very good exhibit. Held work comes back with the measurement
and, where possible, a fix that was tested rather than guessed.

**Your file is never edited to make it pass.** If something has to change,
it goes back to you. The only exception is wiring the room around it, which
is never the telling itself.
