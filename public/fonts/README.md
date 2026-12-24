# Locally hosted fonts

Inter and Plus Jakarta Sans, SIL Open Font License 1.1 (see the accompanying license files). Original upstream sources from the Google Fonts repository:

- `ofl/inter/Inter[opsz,wght].ttf`, Git blob `047c92f6e2212473dc436020afed689527076d44`
- `ofl/plusjakartasans/PlusJakartaSans[wght].ttf`, Git blob `0cb13a998ed525ba226d911b10d6c4c4f923a961`

Converted to WOFF2 using fontTools 4.57.0 and Brotli. Inter optical size pinned to 14 (upstream default); weight ranges match the previous requested normal weights (Inter 400–700, Jakarta 600–800). Latin subset includes Portuguese accents, Latin-1, common punctuation and symbols; remaining upstream cmap characters are in the extended subset. Unicode ranges in src/styles.css are generated from the source cmap, with no overlap. All original cmap code points were verified present in the respective output. Asset names include the first 12 characters of the SHA-256 of their contents. No preload (to avoid competing for critical CSS), no cache settings changed. Browser-level visual and CLS checks remain necessary before release.

Source: https://github.com/google/fonts
