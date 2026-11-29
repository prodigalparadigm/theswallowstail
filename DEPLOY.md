# Deploying The Swallow's Tail

**Status, 29 November 2026, evening: LIVE at https://theswallowstail.com.**
Shipped. Nothing is pending.

| | |
| --- | --- |
| Canonical address | `https://theswallowstail.com` (apex) |
| www | 301 to the apex |
| http | 301 to https |
| HTTPS | enforced, certificate approved |
| Serving | v1_2, index.html md5 `23391b1ae1f4ab34fd92f4e4dcd1279b` |
| Indexable | yes, `robots.txt` open |
| Source | `main` at root, Pages, repo `prodigalparadigm/theswallowstail` |
| github.io address | now redirects to the apex, as Pages does once a CNAME exists |

## How it was done, in the order it happened

1. Two unique files out of six downloads went into the repo untouched.
2. `qa.mjs` and `proof.sh` written; `main` deliberately empty while the work
   sat on `v1-build`, because publishing this domain was Kathleen's call.
3. She cleared it: repo created public, Pages on, merged, live on github.io
   with `robots.txt` closed so the test copy could not be indexed as canonical.
4. The build record went to the Fables as a doc. The cloud desk read it,
   accepted both rule breaches it flagged, and shipped v1_2: the byline under
   Exhibit I, the Riemann row out of ember, and an erratum line because rule 4
   says mistakes stay on the wall.
5. Kathleen moved the DNS at Squarespace: four A records to 185.199.108-111.153
   and `www` CNAME to `prodigalparadigm.github.io`, Squarespace's own records
   removed.
6. `CNAME.when-dns-moves` renamed to `CNAME`, `robots.txt` opened, pushed, and
   the Pages custom domain set. The first attempt to enforce HTTPS was refused
   because the certificate had not been issued; it was approved about a minute
   later and enforcement went on cleanly.

## If the domain ever has to come back off

    gh api -X PUT repos/prodigalparadigm/theswallowstail/pages -f cname=
    git mv CNAME CNAME.when-dns-moves
    printf '# closed while the github.io copy is the only copy\nUser-agent: *\nDisallow: /\n' > robots.txt
    node qa.mjs && git commit -am "Park the domain again" && git push

The harness checks the pairing, not a fixed state: exactly one of `CNAME` or
`CNAME.when-dns-moves` must exist, and `robots.txt` has to match whichever it
is. An armed domain with a closed `robots.txt` fails, and so does a parked one
left open.

## The DNS, for the record

    A      @      185.199.108.153
    A      @      185.199.109.153
    A      @      185.199.110.153
    A      @      185.199.111.153
    CNAME  www    prodigalparadigm.github.io

Registrar and nameservers stay at Squarespace. The same five records run
flyer2fork.com, thekurultai.com, mastersori.com and rippertherecruiter.com.

## Still open, and not blocking

The foyer links scarceswallowtail.com as "the butterfly next door". That
domain is still on Squarespace serving a Coming Soon, so the link lands on a
placeholder until its DNS moves too. It is the one visibly unfinished thing a
reader can reach from here.
