'use strict';

var browser = typeof browser !== "undefined" ? browser : chrome;
var enableRedirect = true;
// Until the saved choice has loaded, enableRedirect is only the default and must not be acted on
var stateLoaded = false;
var toggleOnLoad = false;
var lastSave = Promise.resolve();

function validate_onion_host(hostname) {
    if (!hostname.endsWith(".onion")) {
        throw new URIError("not an onion host:" + hostname);
    }

    hostname = hostname.substring(0, hostname.length - ".onion".length);

    var i = hostname.lastIndexOf(".");
    if (i != -1) {
        hostname = hostname.substring(i + 1);
    }

    if (hostname.length == 56) {
        // Work on assumption it is a v3 address
    } else if (hostname.length == 16) {
        // Work on assumption it is a v2 address
    } else {
        throw new URIError("unknown onion address type");
    }
}

function tor_redirect(details) {
    // If disabled, don't care to redirect
    if (stateLoaded && !enableRedirect) return;

    var onion_location_header = details.responseHeaders.find(function (header) {
        return header['name'].toLowerCase() == 'onion-location';
    });
    if (onion_location_header === void 0) return;

    // Hold the page until the saved choice is known
    if (!stateLoaded) {
        return stateReady.then(function () {
            return tor_redirect(details);
        });
    }

    var onion_location;
    try {
        onion_location = new URL(onion_location_header.value);
    } catch (e) {
        console.log("Invalid Onion-Location uri: not a URL:", onion_location_header.value);
        return;
    }

    // The Onion-Location value must be a valid URL with http: or https: protocol and a .onion hostname.
    if (onion_location.protocol !== "http:" && onion_location.protocol !== "https:") {
        console.log("Invalid Onion-Location uri: unexpected scheme:", onion_location.protocol);
        return;
    }

    try {
        validate_onion_host(onion_location.hostname);
    } catch (e) {
        console.log("Invalid Onion-Location uri:" + e.message);
        return;
    }

    // The webpage defining the Onion-Location header must be served over HTTPS.
    var old_location = new URL(details.url);
    if (old_location.protocol !== "https:") {
        console.log("Ignoring Onion-Location: not served over HTTPS");
        return;
    }

    // The webpage defining the Onion-Location header must not be an onion site.
    if (old_location.hostname.endsWith(".onion")) {
        console.log("Ignoring Onion-Location uri: already an onion host:", old_location.hostname);
        return;
    }

    console.log("Redirecting to Onion-Location: ", onion_location.href);
    return {
        redirectUrl: onion_location.href,
    };
}

browser.webRequest.onHeadersReceived.addListener(
    tor_redirect,
    // Only the page itself: an image, script or frame with the header stays where it is
    { urls: ['<all_urls>'], types: ['main_frame'] },
    ['blocking', 'responseHeaders']
);

browser.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'ONION_LOCATION_FOUND') {
        const details = {
            url: sender.tab.url,
            responseHeaders: [{ name: 'Onion-Location', value: message.onionLocation }]
        };
        // tor_redirect returns a promise while the saved choice is loading
        Promise.resolve(tor_redirect(details)).then(async function (redirect) {
            if (!redirect) return;
            // The tab may have moved on to another site or closed in the meantime
            const tab = await browser.tabs.get(sender.tab.id);
            if (new URL(tab.url).origin !== new URL(details.url).origin) return;
            await browser.tabs.update(tab.id, { url: redirect.redirectUrl });
        }).catch(function (e) {
            console.log('Could not redirect the tab:', e.message);
        });
    }
});

// Make sure correct icon and title (toolbar button tooltip) is shown
function updateIcon() {
    browser.browserAction.setIcon({
        path: enableRedirect ? {
          19: "icons/icon-enabled-19.png",
          38: "icons/icon-enabled-38.png"
        } : {
          19: "icons/icon-disabled-19.png",
          38: "icons/icon-disabled-38.png"
        }
    });
    browser.browserAction.setTitle({
        // Screen readers can see the title
        title: enableRedirect ? 'Onion Everywhere\n(Enabled - Click to toggle)' : 'Onion Everywhere\n(Disabled - Click to toggle)'
    });
}

async function loadState() {
    try {
        const saved = await browser.storage.local.get('enableRedirect');
        // Enabled unless the user turned it off
        enableRedirect = saved.enableRedirect !== false;
    } catch (e) {
        console.error("Could not load the saved choice, redirects are enabled:", e);
    }
    stateLoaded = true;

    if (toggleOnLoad) {
        toggle();
    } else {
        updateIcon();
    }
}

function saveState() {
    // One write at a time, so an older write can't finish last and overwrite a newer choice
    lastSave = lastSave.then(function () {
        return browser.storage.local.set({ enableRedirect: enableRedirect });
    }).catch(function (e) {
        console.error("Could not save the choice:", e);
    });
}

function toggle() {
    enableRedirect = ! enableRedirect;
    updateIcon();
    saveState();
}

// On toolbar button click
browser.browserAction.onClicked.addListener(function (tab) {
    if (stateLoaded) {
        toggle();
    } else {
        // Applied to the saved choice as soon as it has loaded
        toggleOnLoad = ! toggleOnLoad;
    }
});

// Show proper icon and title once the saved choice is known
var stateReady = loadState();
