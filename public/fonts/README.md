# Fonts

Instrument Serif is installed from npm (`@fontsource/instrument-serif`).

General Sans is not on npm. Download it from Fontshare, confirm its current
license terms for commercial use, and place the variable font here as:

    public/fonts/GeneralSans-Variable.woff2

`app/globals.css` already declares the @font-face. Until the file exists the
site falls back to system-ui.
