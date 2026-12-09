# Real Abodes website

A plain HTML, CSS and JavaScript website. There is no build step, no server code and no database: every page is a ready-to-serve `.html` file.

## Folder layout

```
index.html            Home page
projects.html         All projects (list of cards)
about.html            About us
contact.html          Contact page (form opens WhatsApp)
404.html              "Page not found" page
project/
  _template.html      Project page template: copy this to make a new project page
  azure-residence.html   Sample project pages built from the template
  oasis-towers.html      (replace them with your real projects)
  palm-gardens.html
assets/
  css/style.css       All styles (brand colours and fonts are at the top)
  js/main.js          All behaviour: menu, animations, gallery, tabs, forms
  images/             Logos, team photos, preloader logo
  video/hero.mp4      Home page background video
sitemap.xml           List of pages for search engines
robots.txt
vercel.json           Vercel settings (clean URLs and old-page redirects)
favicon.ico, og-image.jpg
```

## Add a new project

1. Copy `project/_template.html` and rename the copy to the project's web address, for example `project/rama-krystal-one.html`. The page will be at `realabodes.in/project/rama-krystal-one`.
2. Open the copy and follow the guide comment at the top of the file: update the `<head>` details (title, description, links, image, structured data) and change `noindex, nofollow` to `index, follow`.
3. Replace the content section by section. Each section starts with a `SECTION:` comment; sections marked optional can be deleted as a whole block.
4. Put the project's photos in `assets/images/projects/<project-name>/` and point the `src` links at them, e.g. `../assets/images/projects/<project-name>/photo.jpg`.
5. Add a card for it in `projects.html` (copy an existing card), optionally feature it in the "Featured Projects" block of `index.html`, and add its address to `sitemap.xml`.

Delete the three sample project pages (and their cards) once your real projects are in.

## Forms (emailed to you)

The contact form and the "Interested?" form on project pages send each message to your email through Web3Forms, a free form service (no server needed).

One-time setup:

1. Go to https://web3forms.com, enter the email address that should receive the messages, and copy the access key they email you.
2. Open `assets/js/main.js` and paste the key between the quotes at the top: `var WEB3FORMS_KEY = 'your-key-here';`
3. Save. Every form submission now arrives in that inbox, with the project name in the subject line.

Until a key is added, or if sending ever fails, the form opens WhatsApp (to `WHATSAPP_NUMBER`, also at the top of `main.js`) with the visitor's details filled in, so no enquiry is lost.

## Preview on your computer

Double-click `index.html` to open it in your browser. All links and files use relative paths, so the site works straight from the folder.

Pages inside `project/` reach shared files with `../` (for example `../assets/css/style.css`). Keep that when you copy the template, and keep project pages inside the `project/` folder.

`404.html` is the exception: it uses paths that start with `/` because Vercel shows it at any address, so it only looks right once deployed.

## Deploy on Vercel

1. Import the repository in Vercel.
2. Framework Preset: **Other**. Leave Build Command and Install Command empty, and set Output Directory to `.` (the project root).
3. Deploy. `vercel.json` turns on clean URLs (`/about` serves `about.html`) and sends the old `/blog`, `/admin` and `/login` addresses to the home page.

If the Vercel project was used for the old version of the site, check that Framework Preset is now "Other" and the Output Directory is no longer `dist`, and remove the old `VITE_SUPABASE_*` environment variables.
