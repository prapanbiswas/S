# ShokherSrity — Wedding Photography Website

## Overview
Static HTML/CSS/JS website for ShokherSrity, a premium wedding photography service in Bangladesh. The site features a homepage, gallery, reels, packages, and contact page, plus an embedded WhatsApp widget. All content is driven from **Firebase Realtime Database** and managed via a built-in admin panel (`admin.html`).

## Project Layout

### Pages
- `index.html` — Homepage (hero, about, gallery preview, testimonials, CTA)
- `gallery.html` — Masonry photo gallery with category filters and lightbox
- `reels.html` — Immersive vertical-scroll cinematic reels/video page
- `packages.html` — 3-tier package cards + custom price calculator
- `contact.html` — Contact cards, business hours, FAQ accordion, Google Map
- `admin.html` — Password-protected Firebase admin dashboard

### Core Assets
- `style.css` — Main stylesheet (Golden Liquid Glass design system)
- `script.js` — Main client-side UI script (animations, nav, lightbox, etc.)
- `whatsapp-widget.js` — WhatsApp chat widget
- `pwa.js` — PWA service worker registration
- `sw.js` — Service worker (cache-first strategy)
- `manifest.json` — PWA web app manifest
- `image_catalog.js` — Legacy image catalog (kept as static fallback reference)
- `attached_assets/` — Image and video assets

### Firebase Infrastructure
- `firebase-config.js` — Firebase app initialization; exposes `window.db` and `window.auth`
- `firebase-db-seed.json` — Complete database seed (156 gallery images + all packages + reels + contact + homepage data) — import this into your Firebase RTDB
- `firebase-security-rules.json` — RTDB security rules (public read, admin-only write)
- `firebase-gallery.js` — Fetches gallery_page; rebuilds masonry grid and homepage featured section
- `firebase-homepage.js` — Fetches homepage; hydrates hero, about, stats, testimonials, CTA
- `firebase-reels.js` — Fetches reel_page/videos; rebuilds reels feed DOM
- `firebase-packages.js` — Fetches package_page/tiers; rebuilds tier headers and package cards
- `firebase-contact.js` — Fetches contact_page; updates phone, email, location, map, hours, stats, WhatsApp buttons
- `firebase-footer.js` — Fetches site_settings/footer; hydrates brand text, email, phone, social links, copyright year on every public page
- `admin.js` — Admin panel JS (auth guard, CRUD operations, isActive toggles)
- `reels.js` — Extracted reels interaction script (static fallback while Firebase loads)
- `packages-modal.js` — Extracted coming-soon modal script for packages page

## Firebase Setup (One-Time)

1. **Create Firebase project** at https://console.firebase.google.com
2. **Enable Realtime Database** (Start in test mode, then apply the security rules)
3. **Enable Authentication** → Email/Password provider
4. **Replace placeholders** in `firebase-config.js` with your real config values
5. **Import seed data**: In the Firebase console, import `firebase-db-seed.json` into your RTDB root (includes `site_settings/footer` for footer hydration)
6. **Apply security rules**: Paste the contents of `firebase-security-rules.json` into your RTDB Rules tab, replacing `TARGET_ADMIN_UID` with your admin user's UID
7. **Create admin user**: In Firebase Auth console, create an email/password user; copy their UID into the rules
8. **Update `TARGET_ADMIN_UID`** in `admin.js` (the constant at the top) with the same UID

## Replit Setup
- Workflow `Start application` serves the static files via `python3 -m http.server 5000 --bind 0.0.0.0`
- Frontend bound to `0.0.0.0:5000` for the Replit preview proxy
- No backend; pure static site

## Deployment
Deployed as a static / autoscale site serving the HTML files. Also targeted for GitHub Pages at `https://shokhersrity.github.io/` (push from the Replit Git pane).

## Architecture Decisions

### Firebase Data Flow
- Each page loads Firebase compat SDK v9 from CDN, then `firebase-config.js`, then `script.js`, then the page-specific `firebase-*.js` file
- Firebase hydration JS files fetch data on `DOMContentLoaded` and replace static HTML with live DB values
- `isActive: false` on any node hides it from the public site instantly without a redeploy
- `script.js` no longer auto-calls `buildGalleryGrid()` / `buildHomepageFeatured()` — those are called by `firebase-gallery.js` after Firebase data arrives

### CSP (Content Security Policy)
All 5 pages + admin.html include a `<meta http-equiv="Content-Security-Policy">` tag:
- `script-src`: self + gstatic.com + googleapis.com + unpkg.com + *.firebaseio.com + *.firebasedatabase.app
- `style-src`: self + fonts.googleapis.com + unpkg.com + unsafe-inline
- `connect-src`: Firebase RTDB (https + wss) + identitytoolkit + securetoken + googleapis
- `object-src 'none'` — blocks Flash/plugins
- All previously-inline scripts extracted to external files (reels.js, packages-modal.js, admin.js)

### Admin Panel (`admin.html` / `admin.js`)
- Login screen uses Firebase Auth email/password
- After login, checks `user.uid === TARGET_ADMIN_UID` — redirects to `index.html` if mismatch
- Dashboard shows live counts for gallery images, reels, packages, tiers
- Sidebar nav for: Dashboard, Homepage, Gallery, Reels, Packages, Contact
- Per-section: toggle `isActive` switches, add-new forms, delete buttons
- Inherits exact design system (Cormorant Garamond + Inter, Golden Liquid Glass, style.css)

### Glassmorphism Token System
- Nav surface: `--nav-bg`, `--nav-blur`, `--nav-border` CSS custom properties
- sticky navbar = blur(12px)/60% opacity/0 radius
- cards = blur(8px)/50-60%/preserve radius
- modals = blur(20px)/70%/20px radius
- full-screen overlays = blur(40px)/40%
- tooltips/small buttons = blur(6px)/85%

### PWA
`manifest.json` + `sw.js` (cache-first) + `pwa.js` — notification permission requested 3 seconds after page load

### Dark Mode Glass
- Dark-context: `rgba(15,15,20,0.65)` bg + `rgba(255,255,255,0.10)` border
- Light-context: `rgba(255,255,255,0.60)` bg + `rgba(255,255,255,0.40)` border

## SEO
All five pages have a full SEO head block:
- Keyword-rich `<title>` and `<meta description>` (brand + service + locations: Bangladesh, Faridpur, Dhaka, Bhanga)
- Comprehensive `<meta keywords>` covering brand variants (incl. Bengali শখের স্মৃতি) and service keywords
- `canonical` URLs pointing to `https://shokhersrity.github.io/<page>`
- Open Graph + Twitter Card meta; Schema.org JSON-LD per page
- `robots.txt`, `sitemap.xml`, `.nojekyll` for GitHub Pages

## User Preferences
- Do NOT alter the existing CSS or visual HTML structure of any public page
- Firebase data injection is the only change to data-driven sections
- Admin panel must match the same Cormorant Garamond + Inter + gold design system
