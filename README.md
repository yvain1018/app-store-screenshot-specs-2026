# App Store & Google Play Screenshot Specs (2026) + PNG Alpha Checker CLI

Practical 2026 reference for mobile indie developers shipping localized screenshots to **App Store Connect** and **Google Play Console** — plus a zero-dependency Node.js CLI (`check-alpha.mjs`) to catch PNG alpha-channel rejections before upload.

---

## 1. Exact 2026 Store Screenshot Dimensions

Apple dropped inch-based tab names in App Store Connect and now requires the **6.3" iPhone display** (`1206×2622`) or cascading from the 6.9" slot cleanly.

| Store / Device Slot | Portrait (px) | Landscape (px) | Notes |
| --- | --- | --- | --- |
| **iPhone 6.3" Display** *(Required primary)* | `1206 × 2622` | `2622 × 1206` | Current default App Store Connect slot |
| **iPhone 6.9" Display** | `1320 × 2868` | `2868 × 1320` | Largest iPhone canvas |
| **iPhone 6.5" Display** | `1284 × 2778` | `2778 × 1284` | Also accepts `1242 × 2688` |
| **iPhone 6.7" Legacy** | `1290 × 2796` | `2796 × 1290` | Older 6.7" exports |
| **iPad 13" Display** | `2064 × 2752` | `2752 × 2064` | Also accepts `2048 × 2732` |
| **Google Play Phone** | `1080 × 1920` | `1920 × 1080` | 9:16 recommended (`min 320px`, max 8 MB) |

---

## 2. Quick CLI: Catch App Store Alpha-Channel Rejections Before Upload

App Store Connect rejects PNGs with an alpha channel or `tRNS` transparency chunk (`Images can't contain alpha channels or transparencies`), even if every pixel looks visually opaque — common when exporting device shadows from Figma or cropping macOS screenshots.

Run `check-alpha.mjs` (Node 18+, **zero npm dependencies**) on your release folder or in CI / Fastlane hooks:

```bash
node check-alpha.mjs ./screenshots
```

Example output:

```text
ALPHA_REJECT  1206x2622  [RGBA (has Alpha)]  (iPhone 6.3" portrait (required primary))  ./screenshots/en/01.png
OK_OPAQUE     1206x2622  [RGB (opaque)]      (iPhone 6.3" portrait (required primary))  ./screenshots/ja/01.png

Checked 2 PNG file(s): 1 opaque, 1 rejected.
```

- Exits `0` when all PNGs are opaque RGB/Grayscale without `tRNS`.
- Exits `1` if any file contains an alpha channel (`colorType 4 / 6` or `tRNS`).

---

## 3. Most Common 2026 Rejection & Localization Pitfalls

1. **Alpha channel metadata (`colorType 6`)**: Flatten onto a solid background (24-bit RGB) when rendering (`{ alpha: false }` in HTML5 Canvas, or strip alpha with `sips` / ImageMagick before upload).
2. **Guideline 2.3.3 (Accurate Metadata)**: Keep device framing clean, avoid fake OS alerts or competitor logos, and make sure real in-app UI matches the binary you submit.
3. **First-3 search thumbnail readability**: iOS Search displays your first 3 portrait slides side by side at thumbnail scale. Subtitle lines under ~28–32 px on `1206×2622` often turn illegible in search results.
4. **Locale expansion & RTL**: German and French headlines often expand 20–35% wider than English; Japanese/Chinese break lines by grapheme rather than spaces; Arabic (`ar`) and Hebrew (`he`) need RTL mirroring (`dir="rtl"`).
5. **Locale fallback quirk**: Any locale you leave blank in App Store Connect automatically falls back to your primary language — you do not have to upload localized sets for every minor market on day one.

---

## 4. Zero-Upload Browser Tools (Free, No Signup)

If you prefer not to script ImageMagick/Figma pipelines, we also run lightweight browser-only tools at **[ScreenParcel (`localepacks.com`)](https://localepacks.com/?ref=github_specs)** where screenshots never leave your device:

- **Free PNG Alpha Remover & `1206×2622` / `1320×2868` Resizer (Zero watermark):**  
  https://localepacks.com/app-store-screenshot-resizer?ref=github_specs
- **Free App Store 3-Up Search Previewer (Light & Dark `390px` card, zero watermark):**  
  https://localepacks.com/app-store-search-preview?ref=github_specs
- **Multi-Locale Screenshot Pack Editor (6 templates, CJK/RTL overflow checks, exact ZIP, `$9`/release or `$39` lifetime — 2 locales free):**  
  https://localepacks.com/editor?sample=3&ref=github_specs

---

## License

MIT — see [LICENSE](./LICENSE).
