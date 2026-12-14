export const web = { origins: ["http://*/*", "https://*/*"] };
export const pauseId = 1;

export function validHost(host) {
  return typeof host === "string" && host.length <= 253 &&
    (host === "localhost" || /^(?:[a-z0-9_-]{1,63}\.)+[a-z0-9-]{1,63}$/.test(host));
}

export function siteFromUrl(url) {
  try {
    const { protocol, hostname } = new URL(url);
    if (!["http:", "https:"].includes(protocol) || !validHost(hostname)) return null;
    return hostname;
  } catch {
    return null;
  }
}

export function coveringSite(host, sites) {
  return host && sites.find(site => host === site || host.endsWith("." + site));
}

// A parent pause supersedes narrower pauses. Every page must have at most
// one effective exception so a single Resume action can fully restore blocking.
export function canonicalSites(sites) {
  const unique = new Set(sites);
  return [...unique].filter(host => {
    let suffix = host;
    while (suffix.includes(".")) {
      suffix = suffix.slice(suffix.indexOf(".") + 1);
      if (unique.has(suffix)) return false;
    }
    return true;
  }).sort();
}

export function pauseRule(sites) {
  return {
    id: pauseId, priority: 10, action: { type: "allow" },
    condition: { topDomains: sites, excludedResourceTypes: ["main_frame"] }
  };
}

export function cleanupStyle(sites) {
  return {
    id: "ad-spaces", matches: web.origins, css: ["spaces.css"],
    runAt: "document_start", allFrames: false, persistAcrossSessions: true,
    excludeMatches: sites.map(host => "*://*." + host + "/*")
  };
}
