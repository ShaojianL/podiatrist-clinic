# Podiatrist clinic

A small, static clinic website. It runs entirely in the browser and can be
published on GitHub Pages; it does not require a server or a build step.

## Edit the website

- Edit `clinic-data.js` to update the clinic name, welcome message, services,
  phone, address, and opening hours. Change `staffTab` to rename the staff
  navigation tab, page heading, and browser title together. Keep the surrounding quotes and commas;
  escape an apostrophe in single-quoted text as `\'`, and use `\n` for a new
  line. Replace the sample details before publishing.
- Edit `index.html` and `staff/index.html` for the page structure and
  `style.css` for their appearance. `app.js` puts clinic details into the pages.
- From the repository root, serve the site over HTTP to preview navigation,
  for example with `python3 -m http.server 8000`, then visit
  <http://localhost:8000>. Running the server from another directory can make
  site assets such as the logo unavailable. The staff page is at `/staff/`
  (requests to `/staff` redirect there). JavaScript must be enabled.

The former password-protected `/admin` page is no longer available. Changes are
made in the repository and become public when committed and deployed. Any
information saved by the old server remains in its existing Docker volume or
local `data/clinic.json` file; copy the values into `clinic-data.js` before
switching. The new website does not read or modify the old data.

For Docker, find the old volume with `docker volume ls`, then inspect its data
with `docker run --rm --mount source=VOLUME_NAME,target=/old,readonly alpine cat /old/clinic.json`
(replace `VOLUME_NAME` with the actual name). Do not remove the volume until
you have copied and verified the details.

## Publish on GitHub Pages

1. Commit and push the website files to GitHub.
2. In the repository's **Settings → Pages**, select **Deploy from a branch**.
3. Choose the branch containing the site and the **/(root)** folder, then save.
4. Open the URL shown in Pages settings once deployment finishes. Push future
   edits to the selected branch to update the site.

GitHub Pages must be available for the repository under its visibility and
account plan. All published site files and clinic details are public.

## Optional Docker preview

Run `docker compose up --build` and visit <http://localhost:3000>. Stop it with
`docker compose down`. The container serves the static files and does not use
the old admin password or data volume.

## Tests

With Node.js 20 or newer, run `npm test`.
