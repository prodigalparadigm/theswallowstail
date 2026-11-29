# Deploying The Swallow's Tail

Status, 29 Nov 2026, 17:05: **live on the github.io address, closed to
crawlers. The domain has not moved.** `theswallowstail.com` still serves the
Squarespace "Coming Soon".

    https://prodigalparadigm.github.io/theswallowstail/

Canonical address chosen: the **apex**, `theswallowstail.com`. The page's own
masthead kicker reads it that way, and so do flyer2fork.com, thekurultai.com,
mastersori.com and rippertherecruiter.com. www will redirect to it.

## Done, and verified

- `index.html` and `exhibits/TEMPLATE.html` are the two unique files out of the
  six downloads (the three zips are byte-identical to each other, and so are
  the three loose HTML files). The live page's md5 still matches the file as
  delivered: `6f31e754c7887eb5caeb9d687260320c`. Nothing in it was edited.
- `node qa.mjs` is 55 offline checks, green. House rules, HTML shape, and the
  emblem's mathematics checked numerically.
- `./proof.sh` is clean at 320, 390, 768 and 1100 CSS pixels, both files, no
  horizontal overflow anywhere.
- All four Wikipedia receipts return 200. So does the fonts stylesheet.
- Checked live in a real browser: no console errors, both display fonts load,
  the dial drives the curve, and the three marked features appear below u=0
  and are gone at and above it, exactly as the caption claims.
- `robots.txt` is closed, so this github.io copy cannot become the indexed
  canonical copy of the domain.
- `CNAME.when-dns-moves` is parked, not armed. No `CNAME` file exists, so the
  github.io URL keeps working and Pages cannot claim the domain early.

## Hers, and all that is left

**Step 1. The DNS move, in Squarespace** (Domains -> theswallowstail.com ->
DNS). The same four records already set for flyer2fork.com:

    A      @      185.199.108.153
    A      @      185.199.109.153
    A      @      185.199.110.153
    A      @      185.199.111.153
    CNAME  www    prodigalparadigm.github.io

Remove the Squarespace A records (198.185.159.x / 198.49.23.x) and the
`www -> ext-sq.squarespace.com` CNAME, and unlink the domain from the
Squarespace site so it does not put them back.

Check it has taken before step 2:

    dig +short theswallowstail.com          # expect the four 185.199.x addresses

**Step 2. Arm the domain and open the door.** Only after step 1 resolves, or
the github.io URL will redirect to a domain that is not there yet:

    cd ~/claude_system/theswallowstail
    git mv CNAME.when-dns-moves CNAME
    printf 'User-agent: *\nAllow: /\n' > robots.txt
    node qa.mjs          # it will note robots is now open; that is the point
    git commit -am "Arm the custom domain and open to crawlers" && git push
    gh api -X PUT repos/prodigalparadigm/theswallowstail/pages \
      -f cname=theswallowstail.com -F https_enforced=true

Then wait for the certificate (usually minutes, up to an hour) and check:

    curl -sI https://theswallowstail.com | head -3
    curl -sI https://www.theswallowstail.com | head -3   # expect a redirect to the apex

If HTTPS will not enforce at first, it is the certificate still being issued.
Wait and re-run the last `gh api` line.

## Two content calls left for the house, not for the desk

Both are judgments about the room's own rules, so they are not mine to make
and the harness does not fail on them:

1. **Rule 5, sign your desk.** Exhibit I has no byline. Which Fable built it
   and when is recorded only on the board ("The cloud desk", "Hung - Exhibit I,
   November 29, 2026") and in the footer's "Built by hand, November 2026". The
   template gives every later exhibit an explicit byline line; the foyer
   exhibit does not have one.
2. **Rule 6, ember marks wrongness.** On the 1919 scoreboard, `.open` is ember
   and `.fell` is blue, so the Riemann row reads in the wrongness color. It
   defends: that row is where the prophecy was most wrong. But an unsolved
   problem is not an error, and a reader who learned the color code from the
   wrong-answer card may read it as one.

## The sister link

The foyer links scarceswallowtail.com as "the butterfly next door". That
domain is also still on Squarespace, so until its DNS moves too the link lands
on a Coming Soon page. Both are moving the same night; if one slips, this is
the link that will look broken.
