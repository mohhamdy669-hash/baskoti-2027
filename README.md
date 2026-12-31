# مهمة 2027 💗

A mobile-first, Egyptian Arabic New Year greeting and mini-game for Noha (Tweety / Baskoti), from hamoditch.

The experience has ten stages: countdown and invitation, a five-question funny quiz, a 2026 memories vote (the engagement day is the special answer), a six-pair real-photo memory game, a 3×3 photo puzzle, a 7-heart collection challenge, a five-question emoji song-title quiz, a secret wedding wish word puzzle, a spinning prize wheel, and the playful love agreement plus animated New Year letter. The included generated instrumental soundtrack is entirely original and can be paused using the music button. The song quiz uses title guesses only, not recordings or lyrics. Includes 25 distinct personal photos, an engagement-day reveal (7 August 2026), a photo slideshow and expandable album.

## Local preview

Open `public/index.html` directly in a browser, or run:

```bash
python -m http.server 8000 --directory public
```

Open http://localhost:8000. There are no app framework, package installs, secrets, external image requests, or backend dependencies.

## Photos (included)

Copy your pictures into `public/photos/` (for example `01.jpg`, `02.jpg`, `03.jpg`). Then edit `public/photos/manifest.js`:

```js
window.LOVE_PHOTOS = [
  {src: "photos/01.jpg", caption: "أحلى ذكرى"},
  {src: "photos/02.jpg", caption: "ضحكتك الحلوة"},
  {src: "photos/03.jpg", caption: "دايمًا سوا"}
];
```

The manifest already includes the photos. Mark six photos with a unique memory label to use them in the memory game; set engagement, puzzle, and cover to true on the chosen individual photos. The slideshow and tap-to-expand album appear after the letter. An empty list falls back to emoji memory and skips the photo puzzle. The supplied duplicate photo was removed, and six sideways pictures were rotated for display.

**Privacy:** use a private GitHub repository and include only photos both of you are comfortable sharing. A Render static site is public to anyone who has its URL; the game and the `noindex` page setting are not access control. If you need password protection, use an authenticated hosting setup instead of public static hosting.

## Publish on GitHub

1. Create a new repository (recommended: private), such as `baskoti-2027`.
2. Upload **all contents of this folder**, preserving subfolders and filenames. Do not upload just the ZIP.
3. Commit to the main branch.

Or use Git:

```bash
git init
git add .
git commit -m "Happy New Year 2027"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/baskoti-2027.git
git push -u origin main
```

## Deploy on Render

The included `render.yaml` supports a Render Blueprint.

1. Sign in at https://dashboard.render.com/.
2. Choose New → Static Site (or Blueprint to use the YAML), connect the GitHub repository, authorize the repo if required.
3. For a manually configured Static Site, enter:

   | Setting | Value |
   | --- | --- |
   | Name | baskoti-2027 (or another available name) |
   | Branch | main |
   | Root Directory | leave blank |
   | Build Command | echo 'Static site ready' |
   | Publish Directory | public |
   | Auto-Deploy | on commit |

4. Create the static site, wait for the deployment, then open the actual `.onrender.com` URL from the Render dashboard. Share only the URL when the site is ready.

Official guide: https://render.com/docs/static-sites

## Customize

- Text, game jokes, and message: `public/app.js`.
- Colors and animations: `public/style.css`.
- Countdown currently uses midnight in Egypt on 1 January 2027.
- Music: original generated Egyptian-style instrumental in `public/audio/baskoti-original.mp3`. It begins after a user interaction and can be toggled in the header. Replace it with your own authorized recording by keeping the same filename or updating the audio source in index.html.
- Name and page title: `public/index.html`.
- Photo list: `public/photos/manifest.js`.
- Both fonts are local subsets of Noto Sans Arabic; license is in `public/fonts/LICENSE.txt`.

Photo and audio assets use relative paths.

No actual GitHub repository or Render service has been created by this source package.
