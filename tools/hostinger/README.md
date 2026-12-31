# Publishing to Hostinger

The live site is served from `public_html` of embeddedlinuxgroup.com. The
subdomains `weenoi` and `elg-platform` live in folders inside it, so never use a
deploy that empties `public_html` (`hosting_deploy`, the static archive deploy).

1. `npm run build`
2. Move each `dist/<page>.html` to `dist/<page>/index.html`, except `index.html` and `404.html`.
3. Copy `_astro.htaccess` to `dist/_astro/.htaccess`. It sits inside that folder so the subdomains are not affected.
4. Upload over the existing files: `.htaccess` and assets first, pages next, `index.html` last.
5. Clear the Hostinger cache, then check the pages and both subdomains.

## The form script

`public/api/enquiry.php` runs on this hosting only (PHP 8.2) and emails the contact and investor forms, files included, to elg.info@. On the Vercel preview there is no PHP, so the forms fall back to opening the visitor's mail app. After the first upload, send one real message with a file and check that it arrives.

A live build stops while `src/data/privacy.ts` is a draft or has no retention period.

## Caching

- Root `.htaccess`: lets the CDN keep pages for a day on the main site only. After uploading, check that `weenoi` and `elg-platform` do not carry this header, and clear the CDN cache.
- `_textures.htaccess` goes to `textures/.htaccess`. Rename a texture when its picture changes.
- The CDN fills up per location, so a page can take a few visits after a clear before `x-hcdn-cache-status` or `age` shows a stored copy.
