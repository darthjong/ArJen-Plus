# ArJen Plus

**ArJen Plus** is a pure PHP 8 and Vanilla JavaScript productivity and digital identity suite featuring **Digital Business Cards**, a **QR Code Generator**, a **URL Shortener**, and an **Email Signature Builder**—designed to run cleanly on **Hostinger Shared Hosting** (Apache + PHP + MySQL/SQLite) with no Node.js runtime or build step required in production.

---

## Core Features

### 1. Digital Business Card
- **Public Shareable Card (`/?card=<slug>`):** Interactive, mobile-first contact card with one-tap **Call**, **Email**, **Website**, **Viber**, **WhatsApp**, **LinkedIn**, **Facebook**, and instant **`.vcf` vCard** contact downloads.
- **30 Curated Color Themes:** Organized across **Corporate**, **Seasons**, **Celebrations**, **Events**, and **Trendy** categories, dynamically tinting both the card header and the animated ambient background canvas.
- **15 Animated JavaScript Banner Effects:** HTML5 Canvas overlays and solid-theme animations including *Slice Cascade*, *Cinematic Pan*, *Digital Pulse*, *Silk Wave*, *Parallax Glow*, *Aurora Curtains*, *Cosmic Starfield*, *Retro Cyber Grid*, *Curtain Split*, *Gala Bokeh*, *Festive Confetti*, *Festival Sparks*, *Winter Snowfall*, *Sakura Petals*, and *Autumn Drift*—with optional **Auto-pair JS effect** matching each theme.
- **Banner & Framing Controls:** Upload a custom header photo banner, use the default sky photo, or switch to a solid animated theme gradient, with horizontal/vertical focal point presets and sliders.
- **Scan-to-Save QR Modes:** Generate and download branded **PNG** or **SVG** QR codes for your **Profile Link**, **Save to Phone (vCard)**, or **Save to Viber**.

### 2. QR Code Generator
- **5 Payload Types:** Website URL, Plain Text, Wi-Fi Credentials (`WIFI:`), Contact vCard, and prefilled Email (`mailto:`).
- **Custom Branding:** Foreground and background color presets or custom pickers, plus optional center logo badge (brand monogram or uploaded logo image) with automatic high error-correction (`H`).
- **Export & Presets:** Download crisp PNG or scalable SVG QR codes and save reusable presets to your workspace.

### 3. URL Shortener
- **Managed Short Links (`/r/<slug>`):** Create custom or randomized slugs with live availability checks, editable titles and destination URLs, click counting, active/paused redirect toggles, and CSV export.
- **Stateless Portable Links (`/?u=...`):** Encode destination URLs directly into portable query links without requiring database lookups.
- **Campaign UTM Tagging:** Built-in `utm_source`, `utm_medium`, and `utm_campaign` builder with quick presets (*Event Standee*, *Print Flyer*, *Product Tag*, *Social Media*, *Email Newsletter*).
- **Instant QR Integration:** Turn any shortened link into a downloadable QR code in one click.

### 4. Email Signature Builder
- **12 Table-Safe HTML Layouts:** Tested for Gmail, Outlook, and Apple Mail:
  - *Classic Corporate*, *Executive Top Bar*, *Minimal Editorial*, *Modern Card Box*, *Split Two-Column*, *Top Brand Stack*, *Accent Role Pill*, *Dark Slate Header*, *Compact Reply*, *Left Accent Stripe*, *Right-Aligned Logo*, and *Digital Card & CTA* (linking straight to your public digital card).
- **Company Logo Sync:** Automatically pulls your **Company Logo** from **My Profile** with selectable **Rounded**, **Circle**, or **Square** frame styles, or lets you upload a custom logo, paste a hosted `https://` image URL, or fall back to initials.
- **One-Click Export:** **Copy for Gmail / Outlook** (rich HTML clipboard), **Copy HTML**, or download a standalone `.html` signature file, with optional confidentiality disclaimer.

### 5. Workspace, Profile & Security
- **Workspace Overview:** Live usage counters (QR codes generated, links shortened, signatures exported), quick launch cards, and recent activity feed, plus Light/Dark mode toggle.
- **My Profile:** Central identity form (Company Logo, Full Name, Role, Department, Company, Office Location, Contact Numbers, Website, Social Links, and Bio) that syncs across your Digital Business Card and Email Signature.
- **Account Security & 2FA:** Password authentication with HMAC-signed session cookies/Bearer tokens, rate-limiting protection, and optional **TOTP Two-Factor Authentication** (Google Authenticator / Authy compatible) with encrypted server secrets and single-use backup recovery codes.

---

## Tech Stack

- **Backend:** Pure PHP 8 (`index.php`, `api/*.php`, `includes/*.php`) using PDO
- **Database:** MySQL / MariaDB (via `api/schema.mysql.sql`) with automatic local SQLite PDO fallback
- **Frontend:** Vanilla JavaScript (`assets/js/*.js`), HTML5 Canvas effects, and precompiled Tailwind CSS (`assets/css/app.css`)
- **Web Server Routing:** Apache `.htaccess` rewrite rules for `/api/*`, `/r/<slug>`, clean URLs, and protected config/data directories

---

## Project Structure

```text
.
├── .htaccess                  # Apache routing, Authorization forwarding, security rules
├── index.php                  # Front controller (workspace shell, public cards, short link redirects)
├── api/
│   ├── index.php              # PHP REST API router (/api/*)
│   ├── config.php             # Env / config.local.php loader & signing secret management
│   ├── config.local.php.example # Sample MySQL credentials config for Hostinger
│   ├── db.php                 # PDO MySQL & SQLite connection + schema initialization
│   ├── schema.mysql.sql       # MySQL table schema for phpMyAdmin / Hostinger Databases
│   ├── auth.php               # Sign up, sign in, session & password endpoints
│   ├── totp.php               # 2FA TOTP enrollment, verification & backup codes
│   ├── security.php           # Token signing, Bearer/cookie auth & rate limiting
│   ├── themes.php             # Shared catalog of 30 card themes & 15 JS banner animations
│   └── workspace.php          # Profile, public cards, QR presets, short links & metrics API
├── includes/
│   ├── helpers.php            # HTML head renderer, URL/phone sanitizers, asset cache-busting
│   ├── workspace-shell.php    # Authenticated & login workspace page template
│   ├── public-card.php        # Public Digital Business Card page template (?card=<slug>)
│   └── short-redirect.php     # Redirect handler for /r/<slug>, ?s=, and ?u=
└── assets/
    ├── css/app.css            # Compiled stylesheet
    └── js/
        ├── app.js             # App shell, navigation, auth, profile & 2FA views
        ├── app-utils.js       # 30 themes, 15 animation definitions, QR/vCard/Viber helpers
        ├── banner-effects.js  # HTML5 Canvas ambient backgrounds & 15 banner JS animations
        ├── card-modal.js      # Live card renderer & share/QR modal
        ├── workspace-tools.js # Digital Card, QR Generator, URL Shortener & Email Signature views
        └── vendor/qrcode.min.js
```

---

## Deploying to Hostinger Shared Hosting

1. **Upload or Sync via Git:**
   - Connect your repository in **Hostinger hPanel → Advanced → Git** and set the **Install Path** to your domain or subdomain's `public_html` directory.
   - Click **Deploy** to pull the pure PHP files into your web root. *(Note: messages saying `composer.json file was not found` are normal because this project has zero Composer dependencies.)*

2. **Configure MySQL Database (Recommended):**
   - Create a MySQL database and user in **Hostinger hPanel → Databases → Management**.
   - Open **phpMyAdmin** for that database and import `api/schema.mysql.sql` to create all required tables (`users`, `totp_configs`, `rate_limits`, `qr_presets`, `short_links`, `public_cards`, `signature_profiles`, `suite_metrics`, `workspace_activity`).
   - Copy `api/config.local.php.example` to `api/config.local.php` and enter your `DB_HOST` (`localhost`), `DB_NAME`, `DB_USER`, `DB_PASS`, and a 32+ character `AUTH_SESSION_SECRET` / `TOTP_ENCRYPTION_KEY`.
   - *(If `DB_NAME` and `DB_USER` are left blank, the app automatically falls back to a protected SQLite database inside `api/data/`.)*

3. **Local AI Studio Preview (Optional):**
   - `preview-server.js` and `package.json` provide a zero-dependency Node.js local preview shim on port `3000` for container environments without PHP, and are automatically blocked from public HTTP access on Hostinger via `.htaccess`.
