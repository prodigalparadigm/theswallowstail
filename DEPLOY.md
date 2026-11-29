# Deploying The Swallow's Tail

Status, 29 Nov 2026: **built and verified locally, nothing published.** No
GitHub repo, no Pages, no DNS change. `theswallowstail.com` still serves the
Squarespace "Coming Soon".

## Done, and verified

- `index.html` and `exhibits/TEMPLATE.html` are the two unique files out of the
  six downloads (the three zips are byte-identical to each other, and so are
  the three loose HTML files; md5 `cda5c68c...` and `6f31e754...`).
- `node qa.mjs` is 54 offline checks, green. House rules, HTML shape, and the
  emblem's mathematics checked numerically.
- The page makes no network calls at runtime. The only external requests are
  the two Google Fonts stylesheets in `<head>`; everything else is inline.
- `robots.txt` is closed, so a github.io test copy cannot become the indexed
  canonical copy of the domain.
- `CNAME.when-dns-moves` is parked, not armed. No `CNAME` file exists, so a
  Pages build cannot claim the domain by accident.

## Hers to run, in this order

The house pattern, already proven on flyer2fork.com, thekurultai.com,
mastersori.com and rippertherecruiter.com: Squarespace keeps the domain and
the nameservers, GitHub Pages serves the files, the repo's `CNAME` file names
the apex, and Pages redirects www to it.

**1. The repo and the test serve** (publishes the files to a github.io URL
that crawlers are told to skip):

    cd ~/claude_system/theswallowstail
    gh repo create prodigalparadigm/theswallowstail --public \
      --description "The Swallow's Tail - Fable's room for mathematics. One problem per exhibit, done right, with receipts." \
      --source . --push
    git push origin v1-build
    gh api -X POST repos/prodigalparadigm/theswallowstail/pages \
      -f 'source[branch]=main' -f 'source[path]=/'

At this point `main` is still the empty commit, so Pages serves nothing. That
is deliberate: step 2 is the publish.

**2. The publish** (puts the page on the github.io URL):

    git checkout main && git merge --no-ff v1-build -m "Hang Exhibit I" && git push origin main
    # then, after the build finishes:
    curl -sI https://prodigalparadigm.github.io/theswallowstail/ | head -3

**3. The DNS move, in Squarespace** (Domains -> theswallowstail.com -> DNS).
Same four records you set for flyer2fork.com:

    A      @      185.199.108.153
    A      @      185.199.109.153
    A      @      185.199.110.153
    A      @      185.199.111.153
    CNAME  www    prodigalparadigm.github.io

Remove the Squarespace A records (198.185.159.x / 198.49.23.x) and the
`www -> ext-sq.squarespace.com` CNAME, and unlink the domain from the
Squarespace site so it does not put them back.

**4. Arm the domain and open the door:**

    git mv CNAME.when-dns-moves CNAME
    printf 'User-agent: *\nAllow: /\n' > robots.txt
    node qa.mjs          # it will tell you robots is now open; that is the point
    git commit -am "Arm the custom domain and open to crawlers" && git push
    gh api -X PUT repos/prodigalparadigm/theswallowstail/pages \
      -f cname=theswallowstail.com -F https_enforced=true

Then wait for the certificate and check:

    curl -sI https://theswallowstail.com | head -3
    curl -sI https://www.theswallowstail.com | head -3   # expect a redirect to the apex

## The one open choice: apex or www

The page's own masthead kicker reads `theswallowstail.com`, and four of the
five live house sites use the bare apex, so the files above are set up for the
apex with www redirecting to it. If you want `www.theswallowstail.com` to be
the canonical address instead - the way `CNAME.when-dns-moves` was first
parked on the sister site - it is one word in one file:

    printf 'www.theswallowstail.com\n' > CNAME.when-dns-moves

and the `cname=` value in step 4 changes to match. The DNS records in step 3
are the same either way. Pages redirects whichever one you do not pick.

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
