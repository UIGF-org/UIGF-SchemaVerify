![](https://img.shields.io/badge/UIGF-v3.0-green?style=for-the-badge)
![](https://img.shields.io/badge/UIGF-v4.2-red?style=for-the-badge)
![](https://img.shields.io/badge/UIAF-v1.1-orange?style=for-the-badge)
![](https://img.shields.io/badge/SRGF-v1.0-yellow?style=for-the-badge)

# UIGF Schema Verify

This is a simple tool to verify the schema of:

- [UIGF v4.2](https://uigf.org/standards/uigf.html)
- [UIGF v3.0](https://uigf.org/standards/uigf-legacy-v3.0.html)
- [UIAF v1.1](https://uigf.org/standards/uiaf.html)
- [SRGF v1.0](https://uigf.org/standards/srgf.html)

All rights reserved.

## Usage

- Verify the default schema: https://schema.uigf.org/
- Verify UIGF: https://schema.uigf.org/?schema=uigf
- Verify UIAF: https://schema.uigf.org/?schema=uiaf
- Verify SRGF: https://schema.uigf.org/?schema=srgf
- Open the dedicated verifier: https://schema.uigf.org/verify
- Upgrade legacy exports to UIGF v4.2: https://schema.uigf.org/upgrade

The unified tool accepts SRGF 1.0 and UIGF 2.2, 2.3, 2.4, 3.0, 4.0, 4.1 and 4.2 exports. Upgrade output is always UIGF v4.2. UIGF 2.2 name mapping uses the bundled item dictionary and stops with an error when a record cannot be mapped.

The previous UIGF Upgrader deployment redirects to the unified upgrade page.

Static hosting must serve `index.html` for `/verify` and `/upgrade` direct requests. The included `public/_redirects` file provides this fallback on hosts that support Netlify-style redirects.

## Development

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
```
