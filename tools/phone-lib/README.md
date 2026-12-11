# Phone library for the webinar popup

`site/assets/vendor/libphonenumber/libphonenumber.min.js` is libphonenumber-js 1.13.18 (MIT, min metadata + mobile example numbers),
bundled from `entry.js` as one IIFE that sets `window.TMPhoneLib`. Loaded only when the registration popup opens.

Rebuild:
    mkdir /tmp/lpn && cd /tmp/lpn && npm init -y && npm i libphonenumber-js@1.13.18
    cp <repo>/tools/phone-lib/entry.js . && <repo>/privacy/node_modules/.bin/esbuild entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=<repo>/site/assets/vendor/libphonenumber/libphonenumber.min.js
