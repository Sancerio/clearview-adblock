// Compile only syntax that can be translated without dropping restrictions.
const types = new Map(Object.entries({
  script: "script", image: "image", stylesheet: "stylesheet", subdocument: "sub_frame",
  object: "object", xmlhttprequest: "xmlhttprequest", media: "media", other: "other",
  font: "font", websocket: "websocket", ping: "ping"
}));
const domainPattern = /^(?:[a-z0-9_-]+\.)+[a-z0-9-]+$/i;

export function parseFilter(line) {
  const allow = line.startsWith("@@");
  const [pattern, options, extra] = line.slice(allow ? 2 : 0).split("$");
  if (!pattern || extra !== undefined || !/^[\x21-\x7e]+$/.test(pattern) ||
      pattern.includes("#") || pattern.startsWith("||*") || pattern.includes("\\") ||
      (pattern.startsWith("/") && pattern.endsWith("/")) ||
      !/[a-z0-9]/i.test(pattern) || pattern.length > 1000) return null;

  const condition = {};
  const include = new Set(), exclude = new Set(["main_frame"]);
  for (const option of options === undefined ? [] : options.split(",")) {
    if (option === "third-party" || option === "~third-party") {
      if (condition.domainType) return null;
      condition.domainType = option.startsWith("~") ? "firstParty" : "thirdParty";
    } else if (option.startsWith("domain=")) {
      if (condition.initiatorDomains || condition.excludedInitiatorDomains) return null;
      for (const entry of option.slice(7).toLowerCase().split("|")) {
        const negated = entry.startsWith("~");
        const name = negated ? entry.slice(1) : entry;
        if (!domainPattern.test(name)) return null;
        const key = negated ? "excludedInitiatorDomains" : "initiatorDomains";
        (condition[key] ??= []).push(name);
      }
    } else {
      const negated = option.startsWith("~");
      const type = types.get(negated ? option.slice(1) : option);
      if (!type) return null;
      (negated ? exclude : include).add(type);
    }
  }
  if (include.size) {
    condition.resourceTypes = [...include].filter(t => !exclude.has(t)).sort();
    if (!condition.resourceTypes.length) return null;
  } else {
    condition.excludedResourceTypes = [...exclude].sort();
  }

  const domain = pattern.startsWith("||") && pattern.endsWith("^") && pattern.slice(2, -1);
  if (domain && domainPattern.test(domain)) condition.requestDomains = [domain.toLowerCase()];
  else condition.urlFilter = pattern;
  return { priority: allow ? 2 : 1, action: { type: allow ? "allow" : "block" }, condition };
}

export function compile(source) {
  const groups = new Map(), urls = new Map(), domains = new Set();
  let skipped = 0, blocks = 0, exceptions = 0;
  for (const line of new Set(source.split(/\r?\n/))) {
    if (!line || line.startsWith("!") || line.startsWith("[") || line.includes("#")) continue;
    const rule = parseFilter(line);
    if (!rule) { skipped++; continue; }
    const host = rule.condition.requestDomains?.[0];
    if (rule.action.type === "block") {
      blocks++;
      if (host) domains.add(host);
    } else exceptions++;
    if (!host) {
      urls.set(JSON.stringify(rule), rule);
      continue;
    }
    // Group only when every non-host constraint and the action are identical.
    delete rule.condition.requestDomains;
    const key = JSON.stringify(rule);
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key).add(host);
  }
  const rules = [...urls.values()];
  for (const [key, hosts] of groups) {
    const sorted = [...hosts].sort();
    for (let i = 0; i < sorted.length; i += 500) {
      const rule = JSON.parse(key);
      rule.condition.requestDomains = sorted.slice(i, i + 500);
      rules.push(rule);
    }
  }
  rules.forEach((rule, index) => { rule.id = index + 1; });
  return { rules, counts: { blocks, exceptions, domains: domains.size, skipped, chromeRules: rules.length } };
}
