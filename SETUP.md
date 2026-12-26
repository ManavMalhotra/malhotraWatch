# Website setup (for you, not the shop phone)

## Run it on this computer

```
npm install
copy .env.example .env.local     then fill ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Site: http://localhost:3001. Admin: http://localhost:3001/admin. A stand-in database starts by itself.
Sample watches with real photos (free licences, see `scripts/sample-photos/CREDITS.md`): `npm run demo:add` and `npm run demo:remove`, with `npm run dev` running.
On the live shop: `npm run demo:add:live` and `npm run demo:remove:live`. While they are there, every page says they are not for sale.

**If `.env.local` uses the live database:** you see the live watches, and their photos come from the live shop. But every change you make on
this computer changes the live shop too, and a photo added here stays here, so buyers see a broken picture. Add watches only at the live
`/admin`. For safe testing set `DATABASE_URL` to the line in `.env.example`; the stand-in database then starts and updates by itself.
After changing `db/schema.sql`, run `node --env-file=.env.live scripts/db-setup.mjs` before `npm run go-live`.

`npm run typecheck` checks types (run `npm run build` once first). `npm run preview` runs the built version.

## Put it online the first time

Nothing is online until step 6.

1. **Neon** (database, free plan): create a project at neon.com, region Singapore. Copy the connection string.
2. **Cloudflare** (website and photos): create an account, open R2 in the dashboard and finish its sign-up.
   It may ask for a payment method even though this shop should stay inside the free 10 GB.
3. Create a file `.env.live` in the project folder. Git ignores it. Never send it to anyone.
   Use only letters and numbers in the password: a `$` would be changed when it is uploaded.
   ```
   DATABASE_URL=the string from Neon
   ADMIN_PASSWORD=a new one, 12 or more characters
   SESSION_SECRET=64 random characters
   SITE_URL=https://your-address
   ```
   For the secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. Create the tables: `node --env-file=.env.live scripts/db-setup.mjs`
5. Sign in: `npx cf auth login`
6. Go live: `npm run go-live`
   Use this and not `npx cf deploy --secrets-file`: settings already loaded on this computer win over the file,
   so the local test password and database could end up online.
   The photo bucket and page store are created for you. The admin goes online with the site, at `/admin`.
7. No domain yet? Put the address the deploy prints into `SITE_URL` and run `npm run go-live` again.
   Until you do, the links inside WhatsApp messages are wrong.
8. Domain: Cloudflare → Workers & Pages → malhotra-watch → Settings → Domains & Routes → Add custom domain.
   Then update `SITE_URL` and run `npm run go-live` again.
9. Before anyone sees it, open Admin → Shop and fill in: photos of the shop, how to pay, delivery time and charge,
   returns, and who handles complaints. The admin reminds you while any of these is empty.

Later code changes: `npm run deploy`. After changing anything in `.env.live`: `npm run go-live`.
If `db/schema.sql` changed, run step 4 again first. It only adds what is missing and keeps the data.

## Check these as soon as it is online (none could be tested on this computer)

- **Processing limit.** Workers & Pages → malhotra-watch → Metrics → CPU time. The free plan allows 10 ms per
  request. If pages fail with "Error 1102", or CPU time sits near or above 10 ms, move to Workers Paid
  ($5 a month).
- A real iPhone: add a watch with camera photos and a video, then open it on an Android phone and play the video.
- Instagram: send yourself the site link in a message, open it there, add a watch and send the cart.
- The WhatsApp button opens the right number with the right message.

## Be found on Google and by AI assistants

Every public page has its own title, description and one fixed address. The shop, its hours and each watch (price, stock, model number)
are also written for machines. `/robots.txt` lets every crawler in except to the admin, `/sitemap.xml` lists pages and photos,
and `/llms.txt` is the whole shop as plain text. All of it follows the admin by itself. Sample watches are left out on purpose.

What only the owner can do:

1. search.google.com/search-console: add the site as "URL prefix", choose "HTML tag", copy the code into `GOOGLE_CODE` in
   `src/app/layout.tsx`, run `npm run go-live`, press Verify, then hand in `sitemap.xml` under Sitemaps.
2. bing.com/webmasters: the same with `BING_CODE`, or import the site from Google.
3. Put the website address on the Google Business Profile.
4. Buy the domain before collecting links and rankings: they belong to the address. After a move, do step 1 again.
   On the domain, look in Cloudflare for settings that block AI crawlers and switch them off.

## When something goes wrong: logs

- Cloudflare dashboard → Workers & Pages → malhotra-watch → **Observability**. Every visit and every error, for 7 days.
- Set in `cloudflare.config.ts`, so each deploy keeps it on. Free up to 0.5 GB a day; above that Cloudflare stops writing until the next day.
- What buyers type into the search is left out of the logs. Search for `video_problem` to see why a phone could not prepare a video.

## Videos

- One per watch, H.264 MP4, at most 60 seconds and 60 MB, stored in R2 under `videos/`. About 15 MB for 30 seconds, so the free 10 GB
  holds roughly 600 of them, less what the photos take.
- The admin's phone converts it (`src/lib/video-upload.ts`, library mediabunny). A removed video is deleted a day later, when something is saved.

## Backups

- A copy of the database is saved to R2 once a week, when someone opens the admin.
  Admin → Shop → Download a copy now gives you one on your own computer. Do that monthly.
- Photos and videos are not in that file. They stay in R2.
- To restore: make a new, empty Neon database, put its string in `.env.live`, then
  ```
  node --env-file=.env.live scripts/db-setup.mjs
  node --env-file=.env.live scripts/restore.mjs the-backup.json
  ```
  It refuses to write into a database that already has watches.

## Good to know

- Changing `ADMIN_PASSWORD` logs every phone out.
- Changes made in the admin show on the website at once. Offers start and stop within about an hour of their date.
- The one known `npm audit` warning is inside a picture-making library that this site does not use.
- Not done yet: Google and email login.
