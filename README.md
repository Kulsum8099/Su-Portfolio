# Umme Kulsum Suriya — Portfolio

Portfolio site for a UX/UI designer with its own content management system.
Every text, image, section, page, colour and menu link on the site is edited in
a password-protected admin panel and stored in MongoDB.

- **Public site:** home, projects, services, case studies and any page added in
  the admin panel. A floating glass menu sits at the top, bottom, left or right.
- **Admin panel** at `/admin`: pages built from sections, projects with
  block-based case studies, services, testimonials, questions, media, messages
  and site-wide settings, with a live preview next to the form.

## Tech stack

| Layer | Tools |
| --- | --- |
| Public site | React 19, React Router 7, Vite 8, plain CSS, no animation library |
| Admin panel | Same app, loaded separately, with Tailwind CSS 4 |
| Backend | Node.js 20.19 or newer, Express 5, Mongoose 9 (MongoDB, GridFS for uploads), sharp |
| Hosting | Vercel (site and serverless API), or any Node host (`npm start`) |
| Quality | ESLint, Node's test runner, Playwright with axe |

## Getting started

You need **Node.js 20.19+** and a MongoDB database made for trying things out.
[DATABASE_SETUP.md](DATABASE_SETUP.md) explains how to get one. Do not point your
computer at the live database.

```bash
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
# edit .env: MONGODB_URI, and MONGODB_DB_NAME=su_portfolio_dev

npm run db:check              # verify the connection
npm run db:migrate            # create collections and the starter content
npm run admin:create          # create your admin login
npm run dev                   # http://localhost:5173 and http://localhost:5173/admin
```

No database yet? `npm run build` and then `npm run demo` start the whole site,
admin panel included, on a throwaway database in memory. The sign-in details are
printed; everything is gone when you stop it.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Site and API together, restarting on changes |
| `npm run build` / `npm start` | Build into `dist/` / serve `dist/` and the API |
| `npm run demo` | The built site on a throwaway database |
| `npm run lint` | ESLint |
| `npm test` | Unit and API tests on an in-memory database |
| `npm run test:browser` | Browser checks on the built site (see Testing) |
| `npm run db:check` | Test the connection and show what the database holds |
| `npm run db:migrate` | Bring a database up to date; add `-- --dry-run` to only list the changes |
| `npm run db:backup` | Save a copy of the database in `backups/` |
| `npm run db:restore -- <file>` | Put a backup into a staging, preview, test or dev database |
| `npm run admin:create` / `admin:reset` | Create an admin login / set a new password |
| `npm run assets:icons` / `assets:images` | Rebuild the icon file / the resized built-in images |

## Using the admin panel

| Screen | What you do there |
| --- | --- |
| **Dashboard** | See messages, drafts and what still needs attention |
| **Pages** | Add, order, hide, copy and remove sections; page address, title and sharing image; publish or keep a draft |
| **Projects** | Name, cover, role, tools and results, plus a case study made of blocks: text, images, galleries, before and after, videos, Figma embeds, numbers, quotes and more |
| **Services, testimonials, questions and other lists** | Entries that sections on any page can show |
| **Profile** | Contact details, social links, work history, résumé file |
| **Settings** | Name and logo, fonts and colours, menu, footer, contact popup, loading screen and cursor, search engines, and every small text on the site |
| **Media** | All uploads with their descriptions; files in use cannot be deleted |
| **Messages** | What visitors sent with the contact form |

Good to know:

- Settings and lists are live as soon as they are saved. Pages have a draft
  until you publish them.
- The person who saved sees the change on the next page load, everyone else
  within a few seconds.
- The last 20 versions of each page, project and settings screen can be opened again.
- If two windows edit the same thing, the second one is warned before it overwrites anything.
- A field that is left empty stays empty on the site. Nothing is filled in for you.
- Phones show the menu at the top or bottom only. A side menu would cover the text.

## How content works

`shared/cms/` describes every editable field once. The API validates with that
description, the admin panel draws its forms from it, the site reads its values,
and a test proves that every text field reaches a page.

To add a section: describe it in `shared/cms/sections.js`, draw it in
`src/sections/`, and register it in `src/sections/index.jsx`. Its form, preview,
validation and tests follow. Blocks work the same way with `shared/cms/blocks.js`
and `src/blocks/CaseBlocks.jsx`.

A database that was never set up shows the starter content. After
`npm run db:migrate` (or the setup button in the admin panel) only saved content
is shown. During a database outage visitors see the last saved copy if the host
still has one, or a page that asks them to try again.

```text
api/index.js        Vercel entry (the same Express app)
server/             API: routes, models, sessions, images, search engine files
shared/cms/         Field descriptions, starter content, validation
scripts/            Database, admin and asset commands
src/
  layouts/          Shell shared by all public pages
  pages/            Page, project, 404 and error screens
  sections/         Page sections
  blocks/           Case study blocks
  components/       Menu, footer, contact window, image viewer and other parts
  styles/           Fonts, design tokens and shared styles of the public site
  lib/              Content loading, theme, motion, preview
  admin/            Admin panel
tests/              Unit and API tests; tests/browser for browser checks
docs/               Responsive checklist
```

## Security

Admin accounts come only from the command line. Passwords are hashed with
scrypt. Sessions are httpOnly, `SameSite=Strict` cookies backed by hashed tokens,
with expiry and sign-in rate limiting. Requests that change data must come from
the site's own origin. Input is validated on the server, and uploads are checked
by content. Secrets live only in environment variables. More in
[DATABASE_SETUP.md](DATABASE_SETUP.md#7-security-guidelines).

The Content-Security-Policy is defined twice: `server/middleware/security.js`
(for `npm start`) and `vercel.json` (for Vercel). Keep both the same.

## Testing

```bash
npm run lint
npm test
npm run build && npm run test:browser          # all browser checks
npm run test:browser -- site                   # or some: responsive, coverage, site, admin
node tests/browser/speed.js                    # loading times on a simulated phone and computer
```

The browser checks need Chrome or Edge. They start their own site on a
throwaway database and never touch a real one.

| Check | What it covers |
| --- | --- |
| `responsive` | 19 window sizes from 320 to 2560 px with short, normal, long and missing content, and every menu position |
| `coverage` | Fills every text field with a unique marker and looks for each on the site |
| `site` | Accessibility, links, menu, contact form, keyboard use, image viewer, reduced motion, outages |
| `admin` | Every screen and field type: create, edit, order, hide, delete, publish, restore, upload |

[docs/RESPONSIVE_CHECKLIST.md](docs/RESPONSIVE_CHECKLIST.md) lists what to look
at by hand on real devices.

## Content to review

Check these before the site goes live:

- **Work history, education and certificates** came from an earlier template.
- **Project numbers** such as "200K+ downloads" were placeholders.
- **Testimonials** marked as samples need to be replaced or removed.
- The **phone number and website** came from an earlier draft.
