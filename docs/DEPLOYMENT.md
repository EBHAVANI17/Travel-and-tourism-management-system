# Deploying and running Travvy

This guide takes Travvy from a fresh server to a live, monitored site, and covers what to do when something goes wrong.

```mermaid
flowchart LR
  U[Traveller / partner] -- HTTPS --> C[Caddy :443<br/>TLS, HSTS, gzip]
  C -- /api/* --> A[Spring Boot API :8081]
  C -- everything else --> W[Next.js web :3000]
  W -- server-side data --> A
  A --> D[(PostgreSQL 16)]
  A -- metrics :9091 --> P[Prometheus<br/>optional]
  B[backup<br/>daily pg_dump] --> D
  A -. SMTP / Twilio / Razorpay .-> X((Providers))
```

Only Caddy is reachable from the internet. The web server, the API, its metrics port and the database stay on the private Docker network.

## 1. Server

* **Size to start:** 2 vCPU, 4 GB RAM, 40 GB SSD (for example AWS Lightsail, DigitalOcean, Hetzner or an Indian region on AWS or GCP). Use 4 vCPU and 8 GB above roughly 150 people using the site at the same moment (see section 8).
* Ubuntu 24.04 LTS with Docker Engine and the Compose plugin.
* Firewall: allow 22 (SSH, your IP only), 80 and 443. Nothing else.
* DNS: an `A` record for your domain (and `www`) pointing at the server.

## 2. Configure

```bash
git clone <your repo> travvy && cd travvy
cp .env.example .env
chmod 600 .env
```

Fill in `.env`:

| Setting | What to put |
|---|---|
| `DOMAIN`, `ACME_EMAIL` | Your domain, and an email for certificate notices |
| `PUBLIC_URL` | `https://<DOMAIN>` |
| `COOKIE_SECURE` | `true` |
| `SPRING_PROFILES_ACTIVE` | empty (no demo data) |
| `DB_PASSWORD` | `openssl rand -base64 32` |
| `JWT_SECRET` | `openssl rand -base64 48` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin account. Remove them from `.env` after the first start |
| `PAYMENT_PROVIDER`, `RAZORPAY_*` | `razorpay` and your keys. See "Payments in production" in the README |
| `COMMISSION_PERCENT`, `PAYOUT_HOLD_DAYS` | Your fee on online payments, and days until a partner's share is due. See "Paying your partners" in the README |
| `PAYOUT_DETAILS_KEY` | `openssl rand -base64 48`. Encrypts partners' bank details: keep a copy outside the server, because backups are useless for these without it |
| `SPRING_MAIL_*`, `MAIL_FROM` | Your SMTP service. Set SPF, DKIM and DMARC for the sending domain, or emails land in spam |
| `TWILIO_*` | For SMS. Indian numbers need a DLT-registered sender ID and templates |
| `LEGAL_NAME`, `LEGAL_ADDRESS`, `SUPPORT_*`, `GRIEVANCE_*` | Your company details, shown on the legal and contact pages |
| `LIVE_PLACES_URL` | Your own or a paid Overpass server. The default public one is shared and slows down or refuses when busy. Empty turns live places off |
| `ROUTING_URL` | Your own OSRM server or a paid one. The default public one allows light use only. Empty turns street routes off |
| `MAP_STYLE_URL` | Leave unset for OpenFreeMap (free, no key), or a MapLibre style of your own. Put any other hosts it loads from in `MAP_HOSTS` |
| `GOOGLE_MAPS_KEY` | Optional. Google's 3D map; see "Google 3D map" below |
| `FX_URL` | Leave unset for daily European Central Bank rates from Frankfurter, or your own copy. Empty shows prices in rupees only. The server needs outbound HTTPS to it |
| `MAP_TILE_URL` | A tile provider or self-hosted tiles. OpenStreetMap's public servers are not for production traffic |

## 3. Start

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps        # all healthy
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f caddy backend
```

Caddy gets a Let's Encrypt certificate on the first request. Open `https://<DOMAIN>`, sign in as the admin, and check **Admin > Operations**: email, SMS and payments should show as set up.

**Updating:** `git pull`, then the same `up -d --build`. The API finishes requests in flight before it stops (graceful shutdown), and database changes are applied automatically by Flyway on start. Take a backup first (section 5).

## 4. Launch checklist

- [ ] HTTPS works, `http://` and `www.` redirect, and [SSL Labs](https://www.ssllabs.com/ssltest/) gives an A
- [ ] `.env` has no demo values; `SPRING_PROFILES_ACTIVE` is empty; demo accounts don't exist
- [ ] Admin password changed; `ADMIN_PASSWORD` removed from `.env`
- [ ] Razorpay: live keys, automatic capture on, webhook set with its secret, one real ₹1 payment and refund tested
- [ ] Email: a booking sends both emails, they arrive in the inbox (not spam), and links point to your domain
- [ ] SMS: a partner gets the new-request SMS
- [ ] Legal and contact pages show your company details, and a lawyer has reviewed the privacy policy, terms and refund policy (they're written for India: DPDP Act 2023, IT Act, Consumer Protection Act, but they are templates)
- [ ] Razorpay's website checks pass: contact, privacy, terms, refund and cancellation pages are linked from the footer
- [ ] Backups run (`ls backups/`), are copied off the server, and a restore has been tested (section 5)
- [ ] Monitoring is running with an alert route to a human (section 6)
- [ ] Map tiles come from a production provider
- [ ] `https://<DOMAIN>/sitemap.xml` lists your pages; submit it in Google Search Console
- [ ] The site installs as an app on a phone (Add to Home screen) and shows the offline page without a connection

## 5. Backups and restore

The `backup` service runs `deploy/backup.sh` when it starts and then every 24 hours:

* a compressed `pg_dump` to `./backups` (`BACKUP_PATH`), checked by listing its contents;
* dumps older than `BACKUP_KEEP_DAYS` (14) are deleted.

**Copy backups off the server**: a backup on the same disk doesn't survive losing the server. For example, a nightly cron job with [rclone](https://rclone.org) to S3, Backblaze B2 or Google Drive:

```bash
15 4 * * * rclone copy /home/travvy/travvy/backups remote:travvy-backups --max-age 48h
```

**Test a restore** every month, into a separate database, without touching the live one:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec backup \
  restore.sh /backups/travvy-<date>.dump travvy_restore_check
# prints the users, bookings and payments it restored; compare with the live site, then:
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec backup dropdb travvy_restore_check
```

**Restore for real** (data loss or corruption): stop the API, restore, start it again.

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml stop backend
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec backup restore.sh /backups/travvy-<date>.dump
docker compose -f docker-compose.yml -f docker-compose.prod.yml start backend
```

Anything after the backup's time is lost. Check Razorpay's Dashboard for payments made in that window.

## 6. Monitoring and alerts

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile monitoring up -d
ssh -L 9090:localhost:9090 <server>      # then open http://localhost:9090/alerts
```

Prometheus scrapes the API's metrics every 30 s and keeps 30 days. The rules in `deploy/prometheus/alerts.yml`:

| Alert | Fires when | First thing to check |
|---|---|---|
| ApiDown | The API doesn't answer for 2 min | `docker compose ps`, backend logs |
| HighErrorRate | More than 2% of requests fail for 5 min | `Unhandled error` lines in the backend logs |
| SlowApi | p95 above 500 ms for 10 min | Database load, slowest URIs |
| MessagesFailing | Any email or SMS gave up after 5 tries | Admin > Operations: the error, then Retry all |
| MessageQueueStuck | A message waits more than 15 min | SMTP/Twilio reachable? `WORKERS_ENABLED` |
| RefundsWaiting | A refund waits more than an hour | Admin > Operations; Razorpay status |
| ManyRateLimited | Clients are being rate-limited | Proxy logs for the source |

To be told about alerts, run [Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/) with your email or Slack and uncomment `alerting` in `deploy/prometheus/prometheus.yml`. Also add an outside uptime check (UptimeRobot, Better Stack) on `https://<DOMAIN>/` so you know when the whole server is down.

Useful metrics: `travvy_bookings_requested_total{kind}`, `travvy_payments_paid_total`, `travvy_payments_paid_paise_total`, `travvy_payments_refunded_total`, `travvy_messages_sent_total{channel}`, `travvy_outbox_pending`, `travvy_refunds_pending`, and `http_server_requests_seconds` per URI.

## 7. When something goes wrong

**A traveller reports an error.** Error messages from the API end with "(Error code …)". Search the backend logs for that code: every log line carries the request id.

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs backend | grep <code>
```

**Emails or SMS aren't arriving.** Admin > Operations shows failed messages with the provider's error. Fix the setting in `.env`, restart the backend, then press **Retry all**.

**A refund is stuck.** Refunds retry every 30 s. Admin > Operations shows the gateway's error. If needed, refund in the Razorpay Dashboard, then record it with **Refunded by hand** so the traveller gets the email.

**Someone is hammering the site.** Per-IP limits answer `429` (sign-in 20 per 10 min, contact form 5 per hour, other changes 120 per minute, reads 600 per minute). For a real attack, put Cloudflare in front of the domain.

**A user asks for their data or to be deleted.** Travellers can do both themselves under **Your account**. For a business account, check its bookings with the partner, then remove its listings and anonymise the account in the database.

**Sign everyone out** (for example after a leaked `JWT_SECRET`): set a new `JWT_SECRET` and restart the backend. All sessions end.

## 8. Load test results

`loadtest/browse.js` (k6) simulates travellers browsing packages, searching nearby places, stays and rentals, plus signed-in travellers pricing stays. Run it against staging, never production:

```bash
k6 run -e BASE=https://staging.example.com -e PEAK=200 loadtest/browse.js
```

Results on one 4-vCPU, 15 GB machine running everything, the load generator included, through Caddy with `/api` routed straight to the API:

| Concurrent users | Requests/s | Errors | API p95 | Page p95 |
|---|---|---|---|---|
| 50 | 66 | 0% | 13 ms | 0.72 s |
| 200 | 249 | 0% | 9 ms | 0.90 s |

* The API is far below its 500 ms target. Before routing `/api` past the Node server, API p95 was about 740 ms at 200 users, so keep that Caddy rule.
* Page rendering in Node is the limit. Pages stay under 1 s at 200 users; beyond that, give the server more CPU or run more web processes.
* Sign-in is deliberately slow (bcrypt, about 250 ms of CPU per attempt) to resist password guessing; it doesn't affect browsing.

## 9. Growing

1. Bigger server (vertical) first: it's the cheapest step.
2. Managed PostgreSQL (AWS RDS, Google Cloud SQL, DigitalOcean) with point-in-time recovery, replacing the `db` and `backup` services.
3. Several API and web instances behind a load balancer. The API is stateless (signed cookies). The background senders are safe on every instance (`FOR UPDATE SKIP LOCKED`). Rate limits are per instance, so move them to Redis or the load balancer at that point.
4. Images on S3 or R2 behind a CDN.

## 10. Free test site (Render)

`render.yaml` puts the whole product in one free container with a free database, demo data and one-tap demo sign-ins. It is for trying Travvy, not for customers.

* Pushes deploy by themselves only if Render's GitHub app is installed on the repository. Otherwise use Manual Deploy on the service's page.
* It sleeps when nobody uses it. The first visit after that takes a minute or two.
* The demo admin's password is replaced by a generated one: Render dashboard > travvy-test > Environment > `ADMIN_PASSWORD`.
* Anyone can use the shared sample accounts, so never enter real personal details. Payments are simulated.
* Render deletes free databases after a while; check the date on the database's page.

## Google 3D map

The directions page shows "See it in Google 3D" when a key is set at build time.

1. In Google Cloud, create a project, turn on billing and enable the **Maps JavaScript API**.
2. Create an API key. Under application restrictions choose **Websites** and add your address, such as `https://travvy.example/*`. Under API restrictions allow only the Maps JavaScript API. The key is visible in the browser, so these restrictions are what protect it. Never use a server key here.
3. Set a daily quota for map loads and a budget alert, so a busy day can't surprise you.
4. Set `GOOGLE_MAPS_KEY` (compose) or `NEXT_PUBLIC_GOOGLE_MAPS_KEY` (Render, in the service's Environment page) and build again.

Google's script loads only when a traveller switches to that map. If the key is refused or over its limit, the free 3D map is shown instead. The security policy allows Google's hosts only when a key is set.
