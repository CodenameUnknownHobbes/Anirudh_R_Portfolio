# Cloudflare events in Wazuh

| File | What it does |
| --- | --- |
| `cloudflare_events.py` | Copies new Cloudflare security events to a file Wazuh reads |
| `owasp_test.py`, `owasp_cases.json` | Sends OWASP style requests to staging and records what was blocked |
| `cloudflare_rules.xml` | Wazuh 4.x rules for both |

The rules were checked against Wazuh 4.9.2 and 4.14.1. **Wazuh 5 does not load XML rules**, so they would need rewriting there.

## Install with Docker

For Wazuh's single-node Docker setup. The collector runs in its own small container, so the Cloudflare token never goes into the manager.

Run these in the `wazuh-docker/single-node` folder, with `REPO` set to where this repository is:

```bash
REPO=~/Anirudh_R_Portfolio
mkdir -p cloudflare
cp "$REPO"/wazuh/{cloudflare_events.py,owasp_test.py,owasp_cases.json} cloudflare/
ls docker-compose.override.yml   # if this file already exists, merge the two by hand
cp "$REPO"/wazuh/docker/docker-compose.override.yml .
(umask 077; touch cloudflare.env)
```

Put two lines in `cloudflare.env`. The token needs only **Zone > Analytics: Read** for this zone:

```
CLOUDFLARE_ZONE_ID=...
CLOUDFLARE_ANALYTICS_TOKEN=...
```

Add this inside the first `<ossec_config>` block of `config/wazuh_cluster/wazuh_manager.conf`. The container overwrites its own `ossec.conf` with this file at every start.

```xml
<localfile>
  <log_format>json</log_format>
  <location>/cloudflare/*.json</location>
</localfile>
```

Then start the collector and install the rules:

```bash
docker compose up -d
docker compose cp "$REPO"/wazuh/cloudflare_rules.xml wazuh.manager:/var/ossec/etc/rules/
docker compose exec wazuh.manager chown wazuh:wazuh /var/ossec/etc/rules/cloudflare_rules.xml
docker compose exec wazuh.manager chmod 660 /var/ossec/etc/rules/cloudflare_rules.xml
docker compose restart wazuh.manager
docker compose logs cloudflare.events   # should say "N new event(s)"
```

Run the OWASP test from the same container:

```bash
docker compose exec cloudflare.events python /app/owasp_test.py --log /cloudflare/owasp-test.json
```

The files in the `cloudflare_events` volume hold visitor IP addresses, which are personal data under GDPR. Empty them from time to time.

## Install on a Linux host

On the Wazuh manager, or on a Linux machine with a Wazuh agent. Needs Python 3.9 or later.

```bash
sudo useradd --system --shell /usr/sbin/nologin cfevents
sudo install -d -m 750 -o cfevents -g cfevents /var/log/cloudflare /var/lib/cloudflare-events
sudo install -d /opt/cloudflare-events
sudo install -m 755 cloudflare_events.py owasp_test.py /opt/cloudflare-events/
sudo install -m 644 owasp_cases.json /opt/cloudflare-events/
sudo install -m 600 /dev/null /etc/cloudflare-events.env
sudoedit /etc/cloudflare-events.env
```

The env file holds the zone ID and a token that can only read analytics for this zone (**Zone > Analytics: Read**):

```
CLOUDFLARE_ZONE_ID=...
CLOUDFLARE_ANALYTICS_TOKEN=...
```

`/etc/systemd/system/cloudflare-events.service`:

```ini
[Service]
Type=oneshot
User=cfevents
EnvironmentFile=/etc/cloudflare-events.env
ExecStart=/usr/bin/python3 /opt/cloudflare-events/cloudflare_events.py
```

`/etc/systemd/system/cloudflare-events.timer`:

```ini
[Timer]
OnCalendar=*:0/5
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cloudflare-events.timer
journalctl -u cloudflare-events   # should say "N new event(s)"
```

Add this inside `<ossec_config>` in `/var/ossec/etc/ossec.conf` on the same machine, and restart its Wazuh service:

```xml
<localfile>
  <log_format>json</log_format>
  <location>/var/log/cloudflare/*.json</location>
</localfile>
```

Copy `cloudflare_rules.xml` to `/var/ossec/etc/rules/` on the manager, owned by `wazuh:wazuh` with mode 660, and restart the manager.

The files hold visitor IP addresses, which are personal data under GDPR. Rotate them, for example with `/etc/logrotate.d/cloudflare`:

```
/var/log/cloudflare/*.json {
    su cfevents cfevents
    weekly
    rotate 4
    missingok
    notifempty
}
```

## OWASP test

```bash
sudo -u cfevents python3 /opt/cloudflare-events/owasp_test.py
```

It only targets `stg.anirudhrebbapragada.com`. In Wazuh, filter on `rule.groups: owasp_test`:

| Rule | Meaning |
| --- | --- |
| 100521 | The test saw the request blocked |
| 100510 | Cloudflare's own event confirms a block. The case name is in the user agent. |
| 100522 | The WAF let it through |

A block is validated when 100521 and 100510 both appear for the same case. Allow about ten minutes for Cloudflare's events to arrive. Events on the Free plan are sampled, so a missing 100510 is a prompt to check, not proof of a failure.

Some cases are expected to get through, because the full OWASP ruleset is a paid feature. A gap on this site means the WAF did not stop the request, not that the site is vulnerable. The script exits with an error only if a case with a known answer changes.

This covers what a WAF can see in a request. It is not a full OWASP Top 10 assessment.

## Tests

```bash
python3 -m unittest
```
