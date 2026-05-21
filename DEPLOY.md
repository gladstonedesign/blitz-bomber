# Blitz Bomber – PWA & hosting

Spelet är konfigurerat som **PWA** (Progressive Web App) med offline-cache via service worker.

## Lokal test

```bash
cd blitz-bomber
npm install
npm run build
npm run preview
```

Öppna länken som visas (t.ex. `http://localhost:4173`) på mobil eller desktop. I Chrome: meny → **Installera app** / **Lägg till på startskärmen**.

## Vercel (gratis)

1. Skapa konto på [vercel.com](https://vercel.com)
2. **Add New Project** → importera Git-repo (GitHub/GitLab/Bitbucket)
3. **Root Directory:** `blitz-bomber` (om repot ligger i undermappen)
4. **Framework Preset:** Vite (fylls ofta i automatiskt)
5. **Build Command:** `npm run build`
6. **Output Directory:** `dist`
7. Deploy → du får en URL t.ex. `https://blitz-bomber.vercel.app`

`vercel.json` i projektet styr SPA-routing.

### CLI (valfritt)

```bash
npm i -g vercel
cd blitz-bomber
npm run build
vercel
```

## Netlify (gratis)

1. Konto på [netlify.com](https://netlify.com)
2. **Add new site** → **Import an existing project**
3. Root: `blitz-bomber`
4. Build: `npm run build`, Publish: `dist`
5. Deploy

`netlify.toml` finns redan i projektet.

### Dra-och-släpp (utan Git)

```bash
npm run build
```

Ladda upp mappen **`dist`** via Netlify Drop: [app.netlify.com/drop](https://app.netlify.com/drop)

## PWA-filer

| Fil | Syfte |
|-----|--------|
| `vite.config.js` | `vite-plugin-pwa`, manifest, Workbox-cache |
| `public/manifest.json` | App-manifest (referens + dev) |
| `public/pwa-192.png`, `pwa-512.png` | Ikoner |
| `public/fonts/` | Typsnitt (04B_19) |
| `src/main.js` | Registrerar service worker |

## Viktigt

- Ljud kräver **ett tryck** på skärmen (Web Audio på mobil).
- **HTTPS** krävs för PWA-installation (Vercel/Netlify har det automatiskt).
- Byt ikon: ersätt `public/pwa-512.png` och `pwa-192.png`.
