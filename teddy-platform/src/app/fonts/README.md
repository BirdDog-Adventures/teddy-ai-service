# Font Files

This directory contains the Obviously font files in .otf format.

## Current Font Files ✅

- `Obviously-Light.otf` (weight: 300)
- `Obviously-Regular.otf` (weight: 400)
- `Obviously-Medium.otf` (weight: 500)
- `Obviously-Semibold.otf` (weight: 600)
- `Obviously-Bold.otf` (weight: 700)

## Font Usage

The fonts are configured in `../fonts.ts` using Next.js `localFont` and will be automatically loaded with the following CSS variables:

- `--font-obviously` - Obviously font family (for headings and brand elements)
- `--font-inter` - Inter font family (from Google Fonts, for body text)

## Font Loading Configuration

- **Display**: `block` - waits for Obviously fonts to load before displaying text
- **Fallback Chain**: Obviously → system-ui → -apple-system → Segoe UI → Roboto → Helvetica Neue → Arial → sans-serif
- **Weights**: All 5 weights (300, 400, 500, 600, 700) are loaded and available

## Typography Usage

- **Headings (h1-h6)**: Use Obviously font with appropriate weights
- **Body Text**: Uses Inter font for optimal readability
- **UI Elements**: Use Inter font for consistency

## Browser Support

.otf fonts are supported in all modern browsers. Next.js will automatically optimize font loading for performance.

## License

Make sure you have proper licensing for the Obviously fonts before deploying to production.
