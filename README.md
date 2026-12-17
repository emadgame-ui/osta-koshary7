# Osta Koshary! — أسطى كشري! 🍲

A fast-paced 2.5D First-Person Egyptian Koshary Shop Simulator built with HTML5 Canvas + vanilla JavaScript. Fully bilingual (**العربية RTL** & **English LTR**) with Web Audio synthesized SFX, unlockable cartoon helpers, a collapsible live upgrades panel, and automatic `localStorage` save persistence.

## Run Locally / التشغيل محلياً
- Double-click `./index.html` in any modern browser (Chrome, Edge, Firefox, Safari, mobile browsers), **or**
- Serve via any static server (`python -m http.server 8080` or VS Code Live Server).

## Free Online Deployment / النشر مجاناً أونلاين
All asset paths are strictly relative (`./index.html`, `./style.css`, `./js/...`) with zero build steps or backend required:

1. **Netlify Drop (Fastest — Drag & Drop):**
   - Go to [app.netlify.com/drop](https://app.netlify.com/drop).
   - Drag the entire `koshary-shop-simulator` folder onto the page to get an instant shareable `https://...netlify.app` link.
2. **GitHub Pages:**
   - Push the `koshary-shop-simulator` folder contents to a GitHub repository.
   - Open **Settings → Pages → Build and deployment**, choose `Deploy from a branch` (`main` / `/ (root)`), and save for a live `https://<username>.github.io/<repo>/` URL.
3. **Vercel:**
   - Run `npx vercel` inside the `koshary-shop-simulator` folder (or import the GitHub repo at [vercel.com](https://vercel.com) with Framework Preset set to **Other** and no build command).
