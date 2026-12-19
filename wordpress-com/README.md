# Export and restore the WordPress.com site

This directory contains the public block source for [Cozywatch](https://cozywatch.org/) as of 19 December 2026. You can copy individual pages, adapt the layout or rebuild the site on a separate WordPress installation.

The [site ZIP](https://github.com/calanchidiskelos/cozywatch-site/archive/refs/heads/main.zip) includes the page export, editable WordPress blocks, media, scripts and both desktop app packages. Extract the outer ZIP before importing. WordPress needs the XML file inside it.

This public snapshot is designed for rebuilding the site. Install WordPress, the theme and plugins separately. The snapshot excludes the database, form responses, private notification settings, user accounts, credentials, DNS records and email configuration.

## Import all 17 pages

1. On a test site, use the [WordPress importer](https://wordpress.org/plugins/wordpress-importer/) or follow the [WordPress.com import guide](https://wordpress.com/support/import/import-a-sites-content/). Select [cozywatch-pages.xml](cozywatch-pages.xml).
2. Assign the placeholder author `cozywatch-import` to an existing account if prompted. The file sets every page to **Draft**. Check the parent and child pages under Overwatch.
3. Find the six **Form placeholder** paragraphs. Replace each one with a local form using [forms.json](forms.json). The Feedback page and the Support panel on Cozywatch Website share one form. Original form IDs could point to unrelated forms on another site.
4. Follow the setup steps below for the theme, media, navigation, templates and site settings. The XML contains pages only. Review every draft before publishing.

To export your own edits, update the files under [pages/](pages/) and the metadata in [site.json](site.json). Run `node wordpress-com/export.mjs` from the repository root to regenerate the XML. Run `node wordpress-com/export.mjs --check` to check that the export matches the source.

## Verify the portable copy

Use Node.js 22 or later. Run these commands from the repository root.

```sh
node wordpress-com/verify.mjs
node wordpress-com/verify.mjs --downloads
```

The first command works offline. It checks the pages, menu, internal links and anchors, form references, images, Workshop scripts and both required app ZIPs.

The optional second command also compares both live WordPress downloads to the same file sizes, ZIP signatures and SHA-256 hashes. It restores a missing app archive to [`downloads/`](downloads/) only after verification and leaves existing files in place. Neither command runs the apps or submits forms.

| App | WordPress download | Bytes |
| --- | --- | ---: |
| [StreamTurn](https://cozywatch.org/streamturn/) | `streamturn-1.2.0-linux-x64.zip` | 219,655 |
| [Cozy Music Cleaner](https://cozywatch.org/cozymusiccleaner/) | `CozyMusicCleaner-1.2.1-English.zip` | 15,212,984 |

Keep both archives intact in `downloads/`. To serve them independently, upload each ZIP to your own host and replace the download URL on the corresponding imported page. Keep the filenames and capitalization listed in [`media.json`](media.json). Preserve the app licenses and third-party notices inside each ZIP.

The [GitHub Actions workflow](https://github.com/calanchidiskelos/cozywatch-site/actions/workflows/wordpress-com.yml) checks the source, XML and both bundled apps on pull requests. Pushes to `main` and manual runs also verify the two live downloads. The `cozywatch-wordpress-com` artifact includes the site source, documentation, export and both app archives.

## Find the source files

| Files | Contents |
| --- | --- |
| [site.json](site.json) | Language, site title, tagline, static home page, page hierarchy, paths, titles, excerpts, source files and original WordPress IDs |
| [pages/](pages/) | Complete block markup for the WordPress code editor, including the Workshop panels and page-specific HTML, styles and scripts |
| [global-styles.json](global-styles.json) and [additional.css](additional.css) | Theme settings, style overrides and global CSS |
| [templates/](templates/), [parts/](parts/) and [navigation/](navigation/) | Front page and page templates, header, footer and main menu |
| [forms.json](forms.json) | Fields, choices and hidden values for the five Jetpack forms |
| [media.json](media.json) and [images/](images/) | Media URLs, file paths, sizes and SHA-256 hashes, plus the site icon, social preview and StreamTurn screenshot |
| [workshop.json](workshop.json) and [downloads/](downloads/) | Workshop versions, release dates, import codes, form IDs, line endings, script files and the two app ZIPs |

## Rebuild on a test site

Use a separate site while you adapt the files. The IDs in the snapshot belong to the original installation. Keep a list of the corresponding IDs on the new site.

1. **Set up WordPress.** Activate the **Ipsum** block theme and Jetpack Forms. To reproduce the original settings, use the English language, site title and tagline in [site.json](site.json).
2. **Check the draft pages.** If you used the XML, keep the imported drafts. For manual setup, copy the slugs, titles, excerpts and hierarchy from the manifest and create Overwatch before its child pages, Cozywatch and Cozychaos. Set the page corresponding to `page_on_front` (original ID `10`) as the static home page when ready to publish.
3. **Upload the assets.** Use [media.json](media.json) to match each local file to its Media Library entry. Set the site icon and social preview. Update image and download URLs in the pages and [header](parts/header.html). In [StreamTurn](pages/streamturn.html), replace both the image block ID and the `wp-image-47` class. For each Workshop script, use the exact uploaded URL and keep the suggested `download` filename lowercase.
4. **Recreate the forms.** Use [forms.json](forms.json) and the table below. Replace each `jetpack/contact-form` block’s `ref` with the new form ID. Preserve both hidden fields in the Workshop forms. To match the original [privacy policy](pages/privacy.html), save responses in the private dashboard and disable email and push notifications. Leave past submissions on the original site.
5. **Apply the styles.** Copy `settings` and `styles` from [global-styles.json](global-styles.json) into the active theme’s user styles. Include [additional.css](additional.css) as the `css` property of `styles` in the same update, or paste it into the editor’s Additional CSS field. Adjust `.page-id-…` selectors to match the new page IDs.
6. **Rebuild navigation and templates.** Replace the four page IDs in the [Main menu](navigation/main.html). Use the new menu ID in place of `"ref":5` in the [header](parts/header.html). Apply the header, [footer](parts/footer.html) and both [templates](templates/) to the active theme.
7. **Check the page content.** If you imported the XML, adjust the IDs and URLs in the drafts. For manual setup, paste the updated markup into the WordPress code editor. Keep the Custom HTML blocks intact. Check that WordPress preserves the copy buttons, download links and Dark Roulette script after saving. Keep each Workshop `textarea` inside its `pre` element to preserve the original quotes and dashes.
8. **Review site-specific details.** Replace the original domain in absolute links, including the [old app page’s redirect](pages/chrome-extensions.html). Update contact addresses, branding and privacy information for your installation.
9. **Test the copy.** Check all four home page destinations, footer links, both copy buttons on each Workshop page, downloads, guides, Dark Roulette and the five forms. Test on desktop and mobile. After publication, check canonical URLs and the sitemap. Record the new IDs and links for your next export.

### Original form IDs

| Form | ID | Hidden fields |
| --- | ---: | --- |
| Cozywatch support | 8 | `Workshop mode` = Cozywatch, `Workshop version` = 0.8.9 |
| Cozychaos support | 9 | `Workshop mode` = Cozychaos, `Workshop version` = 1.7.6 |
| StreamTurn support | 11 | None |
| Website feedback (Feedback and Cozywatch Website) | 13 | None |
| Cozy Music Cleaner support | 84 | None |

## Maintain the downloads

### Publish the website downloads

The [Website template](pages/website.html) links to the original Cozywatch page until you add your own files. To avoid nesting the site inside its own export, only the published page contains the full XML and the final ZIP link. The Workshop-style panel displays the XML as read-only text. Copy and download both use the same text.

1. Update the source pages, page counts and [site metadata](site.json). Run `node wordpress-com/export.mjs`, `node wordpress-com/verify.mjs` and `node wordpress-com/website.mjs --check` from the repository root.
2. Package the public site, including the new XML and both app ZIPs. After committing your edits, run `git archive --format=zip --prefix=cozywatch-site/ --output=../cozywatch-site.zip HEAD`. Extract the result to a clean directory and run the offline checks there.
3. Upload the site ZIP to your own WordPress Media Library. Set your site origin in the manifest before generating the export. In a UTF-8 shell, run `node wordpress-com/website.mjs "https://your-site.example/path/site.zip" > ../website-live.html` with the actual public URL of the upload. This keeps the app files out of the page itself.
4. Paste the generated blocks into the WordPress code editor for the Website page. Replace the original support form with your own. Test the ZIP and XML downloads and compare the copied text to the XML in the archive. Keep the generated HTML outside the repository. Never paste it into the source template.

Repeat these steps whenever publishing a new snapshot. A repository push alone does not change the files served by WordPress.

### Update Workshop and app files

When replacing an app package, update its filename in [the ZIP allowlist](.gitignore), commit the verified new file in `downloads/` and remove the superseded package from the current snapshot. Update [media.json](media.json), the app page, the Website page, both guides and the XML before rebuilding the site ZIP.

The public download links work with the blocks and uploaded files. The **Tools → Cozywatch Downloads** dashboard requires the separate private **Cozywatch Downloads 1.0.0** plugin. The plugin manages Cozywatch, Cozychaos and StreamTurn. Without it, you can update the links and release details directly in the page markup.

When updating a Workshop mode, keep the Media Library text file and the embedded script in sync. The download link serves the uploaded file and the copy button reads the embedded text. Preserve the line endings recorded in [workshop.json](workshop.json) and update the support form’s hidden `Workshop version` field.

For Cozy Music Cleaner, update the ZIP link, version, date and SHA-256 hash on the [app page](pages/cozymusiccleaner.html). Check the new download and update the snapshot before removing the previous package.

The included verifier checks the original Cozywatch paths, filenames and download host. If you change those in your own export, update the corresponding checks in [verify.mjs](verify.mjs).
