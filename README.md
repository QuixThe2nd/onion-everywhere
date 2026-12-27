# Onion Everywhere

A Firefox add-on that opens the Tor version of a website when the site advertises one.

**[Install from Firefox Add-ons](https://addons.mozilla.org/firefox/addon/onion-redirect/)**

## How it works

Sites can announce their `.onion` address with an [`Onion-Location` header or meta tag](https://community.torproject.org/onion-services/advanced/onion-location/). When you open an HTTPS page that has one, the add-on sends the tab to that address. Pages without one load as normal.

Click the toolbar button to turn redirects on or off. Your choice is remembered after a browser restart.

## Before you install

Firefox must already be set up to open `.onion` sites through Tor. The add-on does not include Tor. For setup help, see [this guide](https://news.ycombinator.com/item?id=21344692).

This does *not* provide good privacy guarantees: the normal site is contacted first, before the redirect. Instead, it:

- Normalizes Tor usage, so it is less of an oddity for anyone looking at network traffic
- Makes hidden services available in your regular browser
- Doesn't put load on Tor exit nodes when accessing hidden services

## You might also like

- [NoJS on Onion](https://addons.mozilla.org/firefox/addon/nojs-on-onion/) ([source](https://github.com/QuixThe2nd/NoJS-on-Onion)): blocks JavaScript on `.onion` sites, except the ones you allow.
- [I2P Everywhere](https://addons.mozilla.org/firefox/addon/i2p-everywhere/) ([source](https://github.com/QuixThe2nd/I2P-Everywhere)): the same idea for I2P.
- [Domain Redirector](https://addons.mozilla.org/firefox/addon/domain-redirector/): send any domain to another one with your own rules.

## Credits

Forked from [daurnimator/onion-everywhere](https://github.com/daurnimator/onion-everywhere) and inspired by [sanpi/onion-everywhere](https://gitlab.com/sanpi/onion-everywhere). [hellium6](https://github.com/hellium6) contributed the on/off button.
