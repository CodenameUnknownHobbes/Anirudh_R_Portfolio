# Hosting and WAF on Cloudflare

Cloudflare Workers serves `dist/` as static files on the Free plan. The WAF sits in front of it.

| File | What it does |
| --- | --- |
| `../wrangler.jsonc` | Hosting: `staging` and `production` |
| `../public/_headers` | Security headers, including the CSP |
| `../.github/workflows/cloudflare.yml` | Build and deploy |
| `waf.js` | WAF rules and zone settings |
| `apply.js` | Compares `waf.js` with the zone, and applies it with `--apply` |

## First setup

This is how the site was moved from GitHub Pages, in December 2026. Production stayed on Pages until the last step.

### 1. Move DNS

1. Add `anirudhrebbapragada.com` to Cloudflare on the Free plan.
2. Check it imported all six records: four `A` records (`185.199.108.153` to `185.199.111.153`), the `www` CNAME and the `_dmarc` TXT. Set the `A` records and `www` to **DNS only**.
3. In GoDaddy, replace the nameservers with the two Cloudflare gives you.
4. Wait until Cloudflare shows the zone as active and Universal SSL as active.

### 2. Deploy staging

1. Create an API token from the **Edit Cloudflare Workers** template, limited to this account and zone.
2. In the GitHub repository settings, create the environments `cloudflare-staging` and `cloudflare-production`. Allow only the `main` branch, and require your review on production.
3. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as secrets in both.
4. Run **Deploy to Cloudflare** from the Actions tab with `staging`.
5. Optional: put Cloudflare Access in front of `stg.anirudhrebbapragada.com` to keep it private.

To deploy staging on every push to `main`, set the repository variable `CLOUDFLARE_ENABLED` to `true`.

### 3. Turn on the WAF

Create a second token for this zone only, with **Zone WAF: Edit** and **Zone Settings: Edit**. It stays on your machine.

```bash
export CLOUDFLARE_ZONE_ID=... CLOUDFLARE_API_TOKEN=...
node cloudflare/apply.js          # show what would change
node cloudflare/apply.js --apply
```

In the dashboard, check that the Free Managed Ruleset is on. Leave Bot Fight Mode and automatic Web Analytics off, because they inject scripts that the CSP blocks. Then run the OWASP test in `../wazuh/`.

### 4. Move production

1. Check on staging that both views and `resume.pdf` work.
2. In Cloudflare DNS, delete the four GitHub `A` records, then straight away run **Deploy to Cloudflare** with `production`. It creates the new record and certificate. Visitors with the old address cached still reached GitHub Pages, so it was left running for a day.
3. Replace the `www` CNAME with a proxied `AAAA` record to `100::`, and add a Redirect Rule from `www` to `https://anirudhrebbapragada.com`, keeping the path.
4. After a stable week, turn on HSTS with a one-month max-age. Leave preload off. Turn on DNSSEC and add the DS record at GoDaddy.

## Going back to an earlier version

In the Cloudflare dashboard, open the `anirudh-portfolio-production` Worker, then **Deployments**, and roll back to the version you want. Then revert the change on `main`, or the next deploy brings it back.

GitHub Pages is no longer a fallback. Its workflow and `CNAME` file have been removed.

## Changing WAF rules

Edit `waf.js`, run `apply.js`, then rerun the OWASP test. The Free plan allows five custom rules (three are used) and one rate limit, without regular expressions. `apply.js` stops if it finds rules it does not manage, so it never deletes one made in the dashboard.
