# Fonts

Self-hosted copies of the two typefaces the page uses, latin subset only
(the same files Google Fonts serves for that subset), in WOFF2:

| File | Typeface | Weights / widths | License |
|---|---|---|---|
| `archivo-latin.woff2` | [Archivo](https://github.com/Omnibus-Type/Archivo) by Omnibus-Type | variable, weight 300–700, width 75–125 % | SIL Open Font License 1.1 |
| `jetbrains-mono-latin.woff2` | [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) by JetBrains | variable, weight 400–700 | SIL Open Font License 1.1 |

The `@font-face` rules are declared by a small script in the static `<head>` of
`Portfolio Andre Ricco.dc.html` once the page has loaded, with a `<noscript>`
copy for visitors without JavaScript (see docs/decisoes/0005). The license text:
https://openfontlicense.org/open-font-license-official-text/
