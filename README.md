# Maco de Oro OER Discovery — Prototype

A clickable prototype of the Maco de Oro College Open Educational Resources (OER) library.
It shows the full design and every main feature: the public catalog for students and the
staff portal for admins and librarians.

**This is a static prototype.** There is no server and no database. All data is saved in the
browser's `localStorage`, so:

- Each browser and device has its own copy of the data. Changes you make are not seen by other people.
- The site starts with sample data (programs, subjects, licenses, 16 resources, users, and usage stats).
- **Reset demo data** (in the site footer) restores the original sample data at any time.
- Uploaded files up to 1 MB are kept and can be downloaded again. Larger files are recorded by name and size only.

## Demo accounts

| Role      | Email                 | Password   | What you can do |
|-----------|-----------------------|------------|-----------------|
| Admin     | `admin@gmail.com`     | `admin123` | Everything: approve/reject resources, manage students and staff, catalog, reports |
| Librarian | `librarian@gmail.com` | `admin123` | Add and edit resources (sent to admin for approval), catalog, reports |
| Student   | `student@gmail.com`   | `admin123` | Browse, view, download, and save favorites |

The login page also has one-click buttons for each demo account. You can register a new student account from **Sign up**.

## Pages

**Public site**
- `index.html` — Home: search, stats, browse by program, recently added
- `resources.html` — E-Resources: search, filters (program, type, license), sort, grid/list view
- `resource.html?id=…` — Resource details: metadata, download, save to favorites, citation, related resources
- `guidelines.html` — Licenses, citing, and submitting resources
- `favorites.html` — Saved resources (students)
- `login.html`, `register.html`

**Staff portal** (admin and librarian)
- `dashboard.html` — Stats, charts, pending review queue, top resources
- `manage-resources.html` — All resources by status, approve/reject (admin), edit, archive, and the **MARC 21 record** for each resource (view, edit, lock, regenerate from metadata, download as .mrk)
- `resource-form.html` — Add or edit a resource, with file and cover upload
- `archived.html` — Restore or permanently delete archived resources
- `lookups.html?t=programs|subjects|resourceTypes|licenses` — Manage catalog lists
- `students.html`, `staff.html` — User management (admin only)
- `reports.html` — Usage summary and CSV exports (open in Excel)
- `notifications.html`, `profile.html`

Light and dark mode are available from the moon/sun button.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy

**Vercel:** import the repository and set the **Root Directory** to this folder (`prototype`). No build
command is needed. The framework preset is "Other".

**GitHub Pages:** upload the contents of this folder to a repository and enable Pages for the main branch.

## Built with

Plain HTML, [Tailwind CSS](https://tailwindcss.com) (browser build), and [Alpine.js](https://alpinejs.dev),
loaded from a CDN. No build step is needed.
