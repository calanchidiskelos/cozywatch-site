# Cozywatch

This repository contains the WordPress block source for [cozywatch.org](https://cozywatch.org/). The 19 December 2026 snapshot includes all 17 published pages in English, the templates and styles for the **Ipsum** block theme, the main menu, images, two Workshop scripts and the field definitions for five Jetpack forms.

**[Download the site and both apps](https://github.com/calanchidiskelos/cozywatch-site/archive/refs/heads/main.zip)** · **[WordPress XML](wordpress-com/cozywatch-pages.xml)** · **[Setup guide](wordpress-com/README.md)**

## Copy and customize the site

1. Download and extract the ZIP, clone this repository or make a fork.
2. To import the 17 pages as drafts, open the WordPress importer on a test site and select `wordpress-com/cozywatch-pages.xml`. For one page, copy its [block markup](wordpress-com/pages/) into the WordPress code editor.
3. Use the [setup guide](wordpress-com/README.md) to connect media, templates, styles and navigation. Replace the six form placeholders with your own forms. Feedback and Cozywatch Website share one form. Review the links, contact details and privacy text before publishing.

Both original app ZIPs are in [wordpress-com/downloads/](wordpress-com/downloads/). To host them yourself, upload the two archives intact and update the links on both app pages. Importing the XML alone creates page drafts and leaves the downloads on their original host.

This public package is a portable copy of the site content. It excludes the database, user accounts, credentials, private settings and form submissions. Install WordPress, the theme and plugins separately.

To check the files offline, run the following command from the repository root with Node.js 22 or later.

```sh
node wordpress-com/verify.mjs
```

After editing the pages, run `node wordpress-com/export.mjs` to regenerate the XML. To compare the bundled ZIPs with the live downloads, run `node wordpress-com/verify.mjs --downloads`. This checks sizes and SHA-256 hashes without running the apps or submitting forms.

## Permission to reuse

You may copy, download, export, modify, share and republish the original Cozywatch pages, guides, Workshop scripts and other original site content for any purpose, including commercial use. No fee, credit or separate permission is required. This matches the [site’s reuse policy](https://cozywatch.org/copyright/).

The original site code and export tools use the [BSD Zero Clause license (0BSD)](LICENSE). Third-party software, artwork, trademarks and other third-party material remain subject to their own terms. The two downloadable apps are separate projects.

## Explore the site

The [home page](https://cozywatch.org/) links to [Overwatch](https://cozywatch.org/overwatch/), [GTA VI](https://cozywatch.org/gta-vi/), [Soundtrack](https://cozywatch.org/soundtrack/) and [App](https://cozywatch.org/app/). The footer links to About, Privacy, Copyright and Feedback. Soundtrack opens the [Subwoofer RCF](https://subwoofer-rcf.it/) music blog.

### Overwatch Workshop

| Mode | Version | Release date | Import code | Script |
| --- | --- | --- | --- | --- |
| [Cozywatch](https://cozywatch.org/overwatch/cozywatch/) | 0.8.9 | 16 December 2026 | `SDNEM` | [cozywatch.txt](wordpress-com/downloads/cozywatch.txt) |
| [Cozychaos](https://cozywatch.org/overwatch/cozychaos/) | 1.7.6 | 11 December 2026 | `BT2070` | [cozychaos.txt](wordpress-com/downloads/cozychaos.txt) |

Each page has its own gameplay guide and support form. The `get-code` group contains the import instructions and the **Full Workshop script** panel. The download links point to text files in the WordPress Media Library.

The Cozywatch guide includes a [Dark Roulette simulator](https://cozywatch.org/overwatch/cozywatch/#luck-roll) with six possible effects. Cozychaos takes place on Workshop Island, with seven events, six fighters, a central jump pad and the Mega Boss.

### Apps and website downloads

On [Cozywatch Website](https://cozywatch.org/website/) you can download the site ZIP, open **Full WordPress XML** and copy or save the complete export. Both downloads stay on Cozywatch. The [publishing instructions](wordpress-com/README.md#publish-the-website-downloads) explain how to update the ZIP and XML together.

| App | Platform | Website guide |
| --- | --- | --- |
| [StreamTurn 1.2.0](https://cozywatch.org/streamturn/) | Linux x86-64 | [StreamTurn blocks](wordpress-com/pages/streamturn.html) |
| [Cozy Music Cleaner 1.2.1](https://cozywatch.org/cozymusiccleaner/) | 64-bit Windows | [Cozy Music Cleaner blocks](wordpress-com/pages/cozymusiccleaner.html) |

The two desktop apps have dedicated support forms. The old `/chrome-extensions/` page redirects visitors to [App](https://cozywatch.org/app/).
