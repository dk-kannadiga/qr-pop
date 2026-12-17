# QR Pop

A static QR code studio by DK. Create and check your QR in a browser, then download it for print or screen.

## What you can do

- Generate a URL, plain text, Wi-Fi login, vCard, email, WhatsApp message, UPI payment link, phone call, SMS, location, calendar event or app link.
- Start with eight presets. Mix twelve pixel shapes, ten outer eye shapes and ten inner eye shapes, with individual controls for the three corners.
- Set solid colors, linear and radial gradients, transparent backgrounds, frame styles, captions, error correction and margins.
- Add your own logo, initials or built-in artwork. Logo mode uses high error correction. Uploaded images are converted to PNG for embedding.
- Check the preview locally, copy a PNG or download PNG, SVG, WebP, JPG or PDF. Set the export width between 256 and 4096 pixels. A caption makes the image taller. The PDF contains a losslessly compressed image at a four-inch print width.
- Paste up to 100 lines of links or text into **Bulk create** for a ZIP. Bulk export uses the current design, with a maximum width of 1024 px. Links should include their full scheme, such as `https://`.
- Save designs to the current browser. Switch themes or use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside a text field.

## Before sharing

The scan check compares decoded text with the input. It cannot verify a website, payee, Wi-Fi network or real-world lighting. Always scan a sample on a phone at the intended display or print size. Keep a clear margin and use dark patterns on a light background.

The code contains your data directly. Anyone who scans it can see the contents. Only explicitly saved designs persist in local storage, which is shared by users of the same browser profile on the same origin. Avoid saving sensitive content on shared devices. No tracking, external fonts or hosted QR-generation API are required.

## Build and test

Use Node.js 22 or newer.

```sh
npm ci
npm test
npm run build
```

The compiled `dist/index.html` includes fonts, scripts, styles and third-party notices. Open that file in a browser or serve it over HTTPS. Clipboard controls depend on browser support and permission.

## GitHub Pages

The GitHub distribution includes the built `index.html` at the repository root. Select **Settings → Pages → Deploy from a branch**, then choose the default branch and **/(root)**. After editing `src/`, run the build and commit the updated root file with your changes.

## Project layout

| File | Purpose |
| --- | --- |
| `src/content.js` | Input handling and payload encoding |
| `src/qr.js` | QR matrix styling, eyes, logo, frames and SVG |
| `src/export.js` | Scan checks, image formats, PDF and ZIP |
| `src/app.js` | Editor state, history, actions and storage |
| `src/ui.js` | Form and customization controls |
| `src/style.css` | Responsive layout and themes |
| `tests/studio.test.js` | Payload and decoding tests with jsQR and ZXing |

The build uses node-qrcode, dijkstrajs, jsQR, fflate, Lucide and locally embedded DM Sans, Unbounded and Bricolage Grotesque fonts. License notices are included in the built HTML.

