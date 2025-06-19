# Font Files

This directory should contain the Obviously font files. Please add the following files from your Obviously font installation:

## Required Font Files

- `Obviously-Light.woff2` (weight: 300)
- `Obviously-Regular.woff2` (weight: 400)
- `Obviously-Medium.woff2` (weight: 500)
- `Obviously-SemiBold.woff2` (weight: 600)
- `Obviously-Bold.woff2` (weight: 700)

## Font Usage

The fonts are configured in `../fonts.ts` and will be automatically loaded by Next.js with the following CSS variables:

- `--font-obviously` - Obviously font family
- `--font-inter` - Inter font family (from Google Fonts)

## Fallback

If Obviously fonts are not available, the system will fall back to:

1. system-ui
2. arial

## Converting Fonts

If you have Obviously fonts in other formats (.otf, .ttf), you can convert them to .woff2 using:

1. Online converters like CloudConvert
2. FontSquirrel Webfont Generator
3. Command line tools like `woff2_compress`

## License

Make sure you have proper licensing for the Obviously fonts before deploying to production.
