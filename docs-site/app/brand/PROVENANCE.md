# Provenance of the brand kit

The files of this directory are a copy of `src/` of the private repository `ipsofacto-io/ipso-brand-kit`, without `styles/fonts.css`, at commit `7fff44c5397033a89be6eba68b512f0378c4ee16`. `docs-site/public` holds the favicon, the app icons, the Open Graph image, and the manifest of the kit's `public/` at the same commit.

Do not edit these files here. A change of the identity is a pull request in the kit first, and then this copy is repeated at the new commit and this file names it (ADR-0107).

The kit is private and this repository is public, so the site copies what it needs and does not fetch the kit at build time.

## Copy it

From the root of the ipso repository, with the kit checked out at the commit to take:

```sh
KIT=../ipso-brand-kit
PIN=7fff44c5397033a89be6eba68b512f0378c4ee16
git -C "$KIT" archive "$PIN" src | tar -x -C docs-site/app/brand
rm docs-site/app/brand/styles/fonts.css
git -C "$KIT" archive "$PIN" public | tar -x -C /tmp/ipso-brand-public
for f in favicon.ico favicon.svg apple-touch-icon.png icon-192.png icon-512.png icon-maskable-512.png og-image.png site.webmanifest; do
  cp "/tmp/ipso-brand-public/$f" "docs-site/public/$f"
done
```

`styles/fonts.css` is left out because it imports the fonts from Google Fonts, and the content security policy of the site allows no other origin. The same two families are served from the site by `@fontsource` (`docs-site/app/fonts.ts`). `components/brand-geometry.ts` and `tokens/tokens.ts` are generated in the kit and are never edited by hand.
