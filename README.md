# 200 KB Compressor

A small web app that shrinks **PNG**, **JPEG**, and **PDF** files toward a **200 KB** output cap. Everything runs **in the browser**—files are not uploaded to any server.

## Features

- Drag-and-drop or click to choose a file
- **Images**: JPEG output with tuned quality and resolution until under 200 KB when possible. PNGs with transparency are flattened on a **white** background.
- **PDFs**: Pages are rasterized and rebuilt as a new PDF of embedded JPEGs; quality and render scale are reduced until the whole file is under 200 KB when possible. Long or detailed PDFs may look soft at that size.
- If 200 KB is not reachable without unacceptable loss, the app still offers the **smallest** result it could produce and explains that in the UI.

## Requirements

- [Node.js](https://nodejs.org/) 20+ (aligned with toolchain expectations for Vite 8 and pdf.js)

## Scripts

```bash
npm install    # install dependencies
npm run dev    # local dev server (Vite)
npm run build  # typecheck + production build to dist/
npm run preview # serve the production build locally
npm run lint   # ESLint
```

## Tech stack

- [Vite](https://vitejs.dev/) 8, [React](https://react.dev/) 19, TypeScript
- [Tailwind CSS](https://tailwindcss.com/) v4 (`@tailwindcss/vite`)
- [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`) for rendering PDFs
- [pdf-lib](https://pdf-lib.js.org/) for writing the compressed PDF

## Deploy

The output is static assets in `dist/`. Host on any static host (GitHub Pages, Netlify, Vercel, S3, etc.) with the default SPA fallback if you add client-side routing later (this app is a single page).

## Privacy

Compression uses your CPU and memory only in this tab. No analytics or file upload layer is included in this repository.

## License

This project is licensed under the [MIT License](LICENSE). You may use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software under those terms.

The Software is provided **as is**, without warranty of any kind. The authors are not responsible for any loss of data, quality of compressed output, or fitness for a particular purpose. You use this tool at your own risk.
