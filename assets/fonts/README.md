# Fonts

Self-hosted copies of the three typefaces the page uses, in WOFF2, cut to the
latin subset and pinned to the axes the page uses. Built from the upstream
variable fonts of [Google Fonts](https://github.com/google/fonts) by
`scripts/fonts/subset.py`:

| File | Typeface | Used for | Axes kept | License |
|---|---|---|---|---|
| `big-shoulders-latin.woff2` | [Big Shoulders](https://github.com/xotypeco/big_shoulders) by Patric King (XO Type Co.) | titles (`--font-display`) | weight 600–900, display optical size | SIL Open Font License 1.1 |
| `instrument-sans-latin.woff2` | [Instrument Sans](https://github.com/Instrument/instrument-sans) by Instrument | text | weight 400–700, normal width | SIL Open Font License 1.1 |
| `martian-mono-latin.woff2` | [Martian Mono](https://github.com/evilmartians/mono) by Evil Martians | terminal and labels (`--font-mono`) | weight 400–700, narrowest width | SIL Open Font License 1.1 |

Big Shoulders is declared up front (not preloaded) in the static `<head>` of
`Portfolio Andre Ricco.dc.html`; the other two are declared by a small script
once the page has loaded, with a `<noscript>` copy for visitors without
JavaScript (see docs/decisoes/0005). The license text:
https://openfontlicense.org/open-font-license-official-text/
