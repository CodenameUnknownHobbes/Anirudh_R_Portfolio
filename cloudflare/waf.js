// WAF rules and zone settings, sized for the Free plan: 5 custom rules, 1 rate limit, no regex.
// Rule order matters: the first rule that matches blocks the request.
const path = 'lower(url_decode(http.request.uri.path))';
const query = 'lower(url_decode(http.request.uri.query))';
const contains = (field, words) => words.map((w) => `${field} contains ${JSON.stringify(w)}`).join(' or ');

export const customRules = [
  {
    ref: 'portfolio_methods',
    description: 'Block methods a static site never needs',
    // /cdn-cgi/ is Cloudflare's own path; the staging login uses it.
    expression: 'not http.request.method in {"GET" "HEAD"} and not starts_with(http.request.uri.path, "/cdn-cgi/")',
    action: 'block',
  },
  {
    ref: 'portfolio_scanners',
    description: 'Block probes for hidden files, PHP and WordPress',
    expression: `(${path} contains "/." and not starts_with(${path}, "/.well-known/")) or ${contains(path, ['.php', '/wp-', '/phpmyadmin', '/cgi-bin/'])}`,
    action: 'block',
  },
  {
    ref: 'portfolio_injection',
    description: 'Block common injection and traversal strings in the query',
    expression: contains(query, ['<script', 'javascript:', 'union select', "' or '", '../', '/etc/passwd', '${jndi:']),
    action: 'block',
  },
];

export const rateLimitRules = [
  {
    ref: 'portfolio_rate_limit',
    description: 'Limit each IP to 100 requests in 10 seconds',
    expression: 'starts_with(http.request.uri.path, "/")',
    action: 'block',
    ratelimit: {
      characteristics: ['cf.colo.id', 'ip.src'],
      period: 10,
      requests_per_period: 100,
      mitigation_timeout: 10,
    },
  },
];

// Rocket Loader and email obfuscation inject scripts, which the site's CSP is there to stop.
// HSTS is left out on purpose: turn it on by hand once production has been stable.
export const settings = {
  min_tls_version: '1.2',
  tls_1_3: 'on',
  always_use_https: 'on',
  rocket_loader: 'off',
  email_obfuscation: 'off',
};
