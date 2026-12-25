# Website setup (for you, not the shop phone)

## Run it on this computer

```
npm install
copy .env.example .env.local     then fill ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Site: http://localhost:3001. Admin: http://localhost:3001/admin. A stand-in database starts by itself.
Sample watches and a sample shop photo: `npm run demo:add` and `npm run demo:remove`, with `npm run dev` running.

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

## Check these as soon as it is online (none could be tested on this computer)

- **Processing limit.** Workers & Pages → malhotra-watch → Metrics → CPU time. The free plan allows 10 ms per
  request. If pages fail with "Error 1102", or CPU time sits near or above 10 ms, move to Workers Paid
  ($5 a month).
- A real iPhone: add a watch with camera photos, then open it on another phone.
- Instagram: send yourself the site link in a message, open it there, add a watch and send the cart.
- The WhatsApp button opens the right number with the right message.

## Backups

- A copy of the database is saved to R2 once a week, when someone opens the admin.
  Admin → Shop → Download a copy now gives you one on your own computer. Do that monthly.
- Photos are not in that file. They stay in R2.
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
- Not done yet: the new design (you pick one of three), video (Release 2), Google and email login (Release 3).
