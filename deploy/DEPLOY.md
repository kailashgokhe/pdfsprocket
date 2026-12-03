# PDFSprocket — VPS Deploy + DNS/SSL Guide

Ye guide `pdfsprocket.com` ko live karne ke liye hai. Domain already Porkbun par kharid liya gaya hai; ab bas **VPS → DNS → Docker → Caddy/SSL → Search Console** baki hai.

> Repo: https://github.com/kailashgokhe/pdfsprocket
>
> Canonical origin (code me pehle se baked hai): `https://pdfsprocket.com`
>
> Public contact email: `gokhekailash@gmail.com`

---

## 0. Final facts (confirm kar liye hain)

| Item | Value |
|---|---|
| Domain | `pdfsprocket.com` (registered 30 Nov 2026, expires 30 Nov 2027) |
| Registrar | Porkbun (default nameservers: `curitiba/fortaleza/maceio/salvador.ns.porkbun.com`) |
| Registrant | `Kailash Gokhe`, `gokhekailash@gmail.com` (WHOIS privacy ON, 2FA ON rakhein) |
| Hosting | VPS with Docker — **RupeeCloud Nano** (₹949 + 18% GST = ₹1,119.82/mo, 2 vCPU / 4 GB / 40 GB NVMe, Delhi) |
| Reverse proxy | **Caddy 2** — automatic Let's Encrypt SSL, auto-renew |
| App port | Internal `8080` only. Public me sirf `80` + `443` open karein. |

**Why VPS/shared hosting nahi:** Ghostscript, qpdf, LibreOffice, Tesseract/OCR aur Docker chahiye. Free container platforms par ye binaries install nahi hote, to kai tools disabled dikhenge.

---

## 1. Quick path (TL;DR)

1. RupeeCloud Nano (Ubuntu 22.04) VPS kharido → IPv4 note karo.
2. Firewall par `22`, `80`, `443` open karo.
3. Porkbun DNS me purane parking A/AAAA records delete karo; `A @ <VPS_IP>` aur `A www <VPS_IP>` daalo.
4. VPS par repo clone karo → `cd ~/pdfsprocket/deploy` → `docker compose up -d --build`.
5. Caddy automatically SSL le lega. `curl -I https://pdfsprocket.com` → `200`.
6. Google Search Console me domain verify karo → `https://pdfsprocket.com/sitemap.xml` submit karo.

---

## 2. VPS setup (Ubuntu 22.04)

RupeeCloud me server banate time **Ubuntu 22.04 LTS** chuno aur IPv4 enable rakho. SSH se login karo:

```bash
ssh root@<VPS_IP>
```

Agar aap non-root user se login hain to niche commands ke saath `sudo` rakhein; root hain to `sudo` hata den.

```bash
apt update
apt install -y ca-certificates curl git
apt upgrade -y
```

Docker install karo:

```bash
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
docker --version
```

Optional (non-root user ko docker chalane ke liye):

```bash
usermod -aG docker "$USER"
newgrp docker
```

Firewall — **port 8080 kabhi public mat kholna**, Caddy hi 80/443 par baithta hai:

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
ufw status verbose
```

Agar RupeeCloud panel me firewall/security group bhi hai to usme bhi TCP `22`, `80`, `443` allow karo (ya SSH sirf apne IP tak restrict karo).

---

## 3. DNS — Porkbun me records set karo

Porkbun → **Domain Management → pdfsprocket.com → DNS Records**.

### Pehle ye purane records delete karo

Domain abhi parking IPs par hai — ye saaf karo:

- `A @ → 207.207.210.36`
- `A @ → 207.207.210.50`
- `A @ → 207.207.210.23`
- koi bhi purana `AAAA` record (jaise `64:ff9b::cfcf:d217` wale)

⚠️ **Nameservers mat badlo.** Porkbun ke default namesensors chalne do. Sirf upar wale A/AAAA records delete karo.

### Ab ye do records add karo

| Type | Name | Value | TTL |
|---|---|---|---|
| `A` | `@` | `<VPS_IP>` | 600 (ya Auto) |
| `A` | `www` | `<VPS_IP>` | 600 (ya Auto) |

- IPv4 sirf tabhi add karo jab VPS ko real IPv6 mila ho. Default parking wala `64:ff9b::…` **add mat karo**.
- Cloudflare use kar rahe hain to proxy **grey cloud (DNS only)** rakho. Orange cloud Caddy ke HTTP-01 challenge me interference karta hai.

### Propagation check

Local PC ya VPS par:

```bash
nslookup pdfsprocket.com
nslookup www.pdfsprocket.com
```

Dono me `Address:` aapka `<VPS_IP>` dikhna chahiye. 5–30 min normally, kabhi 1–2 ghante lag sakte hain.

---

## 4. Deploy (Docker Compose + Caddy)

```bash
cd ~
git clone https://github.com/kailashgokhe/pdfsprocket.git
cd ~/pdfsprocket/deploy
```

`deploy/.env` banao — **ye file gitignored hai, kabhi commit mat karna**:

```bash
cat > .env <<'EOF'
# AI tools tabhi dikhenge jab real key hogi. Abhi empty rakho.
PDFSPROCKET_AI_KEY=

# Private traffic dashboard (/stats). Isko khaali chhodo to analytics off rahega.
# Generate karo: openssl rand -hex 32
PDFSPROCKET_ANALYTICS_TOKEN=

# Baad me jab accounts ready hon, uncomment karke real values daalo:
# VITE_ADSENSE_PUBLISHER_ID=pub-################
# VITE_ADSENSE_SLOT_ID=1234567890
# VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
# PDFSPROCKET_ADSENSE_PUBLISHER_ID=pub-################
# PDFSPROCKET_AI_BASE_URL=https://api.openai.com/v1
# PDFSPROCKET_AI_MODEL=gpt-4o-mini
EOF
```

Compose validate karo (local PC par Docker nahi hai, ye command VPS par chalao):

```bash
docker compose config >/dev/null && echo "compose OK"
```

Stack start karo:

```bash
docker compose up -d --build
docker compose ps
```

Pehla build **10–20 min** le sakta hai (apt packages + npm + LibreOffice). App khud ready hone me ~60s lagte hain — pehle minat me `unhealthy` dikhna normal hai.

Logs dekho:

```bash
docker compose logs -f web     # Ctrl+C se bahar
docker compose logs -f caddy
```

---

## 5. SSL / HTTPS verify

DNS + ports theek hone par Caddy khud Let's Encrypt se certificate le lega. **Certbot ki zarurat nahi.**

```bash
curl -I https://pdfsprocket.com/
curl -s https://pdfsprocket.com/health
curl -s https://pdfsprocket.com/api/tools | head -c 300
curl -I https://www.pdfsprocket.com/
curl -I http://pdfsprocket.com/
```

Expected:

| Request | Expected |
|---|---|
| `https://pdfsprocket.com/` | `HTTP/2 200` (ya `HTTP/3 200`) |
| `/health` | `{"status":"ok",...}` |
| `https://www.pdfsprocket.com/` | `308` → `https://pdfsprocket.com/` |
| `http://pdfsprocket.com/` | `308` → `https://pdfsprocket.com/` |

Certificate log check:

```bash
docker compose logs caddy | grep -iE 'certificate|obtain|renew'
```

Caddy certificates `caddy-data` volume me rakhta hai aur **khud renew** karta hai. Ye volume delete mat karna. Port `80` SSL ke baad bhi open rakho (renewal ke liye chahiye).

---

## 6. Google Search Console (GSC)

1. https://search.google.com/search-console → **Add property**.
2. **Domain property** chuno: `pdfsprocket.com` (recommended — DNS TXT verify).
3. Google jo TXT record dega, usse Porkbun DNS me add karo:
   - Type `TXT`, Name `@`, Value `google-site-verification=…`
4. **Verify** dabao. TXT record hata mat dena — verification yahi par depend hai.
5. Left menu → **Sitemaps** → `https://pdfsprocket.com/sitemap.xml` submit karo.
6. Thodi der me `robots.txt`, sitemap aur indexed pages dikhne lagenge. Ranking/indexing guarantee nahi hoti — GSC sirf report deta hai.

---

## 7. Future code updates

Repo me nayi commit push hone par VPS par:

```bash
cd ~/pdfsprocket
git pull
cd deploy
docker compose up -d --build
```

- Sirf `.env` me AI key / rate / ads server ID badla ho to `docker compose up -d` kaafi hai.
- `VITE_*` (ads slot, GA, contact) **build-time** hote hain — unke liye `--build` zaroori hai.
- Purani image cleanup: `docker image prune -f`.
- Container logs per service `10 MB × 3` par rotate hote hain (`deploy/docker-compose.yml`), isliye disk bharne ka risk kam hai.
- `deploy/Caddyfile` me HSTS, `X-Frame-Options`, 420 MB request cap aur hashed assets ke liye immutable caching enabled hai.

Rollback chahiye to:

```bash
cd ~/pdfsprocket
git log --oneline -5
git checkout <old-sha>
cd deploy && docker compose up -d --build
```

---

## 8. Optional configuration

`deploy/.env` me ye sab daal sakte hain:

| Variable | Effect |
|---|---|
| `PDFSPROCKET_AI_KEY` | AI tools (summarizer/translate) enable karta hai. Empty = tools hidden. |
| `PDFSPROCKET_AI_BASE_URL`, `PDFSPROCKET_AI_MODEL` | OpenAI-compatible endpoint/model. |
| `VITE_ADSENSE_PUBLISHER_ID`, `VITE_ADSENSE_SLOT_ID` | Consent-gated ads. Real approved IDs hi daalo. |
| `VITE_GA_MEASUREMENT_ID` | GA4 (`G-…`), consent-gated. |
| `PDFSPROCKET_ADSENSE_PUBLISHER_ID` | Server-side `/ads.txt`. |
| `PDFSPROCKET_ANALYTICS_TOKEN` | First-party analytics + private `/stats` dashboard enable karta hai. `openssl rand -hex 32`. Empty = off. |
| `PDFSPROCKET_ANALYTICS_DIR` | Monthly `.jsonl` analytics files ki directory (default `/data/analytics`, named volume me persist). |
| `JOB_CONCURRENCY` | Parallel jobs (default `4`). |
| `PDFSPROCKET_RATE_MAX`, `PDFSPROCKET_RATE_WINDOW_MS` | Per-IP rate limit (default `120/hour`). |

Secret sirf `deploy/.env` me. `VITE_*` public bundle me chale jate hain — unme kabhi API key mat daalo.

`html-to-pdf` production image me **intentionally unavailable** hai (Chromium/Puppeteer nahi hai). Ye expected hai — site us tool ko disabled dikhaega.

### Private traffic stats (`/stats`)

Site apna khud ka **cookieless, first-party** analytics use karti hai — koi Google Analytics, koi cookie, koi third-party script nahi. Raw IP/user-agent disk par kabhi nahi likhe jate; sirf ek daily anonymous visitor hash banta hai.

VPS par token banao aur `.env` me daalo (token chat me mat bhejo):

```bash
cd ~/pdfsprocket/deploy
TOKEN=$(openssl rand -hex 32)
echo "PDFSPROCKET_ANALYTICS_TOKEN=$TOKEN" >> .env
docker compose up -d --build
docker compose exec web ls -la /data/analytics   # naya volume mount check
```

Phir `https://pdfsprocket.com/stats` kholo aur wahi token paste karo. Dashboard me:

- **Page views / unique visitors / views per day** (7, 30, 90 ya 365 din)
- **Top pages** — kaunse tool/guide sabse zyada khul rahe hain
- **Where visitors came from** — Google, direct, etc. (referrer host)

`/stats` `noindex, nofollow` hai aur `robots.txt` me `Disallow: /stats` hai, isliye Google ise index nahi karega. Analytics files `pdfsprocket-analytics` named volume me rehti hain, container rebuild par bhi safe.

---

## 9. Troubleshooting

| Problem | Kya check karein |
|---|---|
| Caddy certificate nahi mila | DNS dono host par VPS IP? Port `80` open? Cloudflare grey cloud? `docker compose logs caddy` dekho. |
| `502 Bad Gateway` | `docker compose ps` — web up hai? `docker compose logs web`. Startup ~60s wait karo. |
| Upload `413` / reject | Confirm karo ki Caddy hi front me hai. Koi aur proxy ho to uska body limit ≥ `420m` karo. App khud 100 MB/file, 400 MB/job allow karta hai. |
| Rate limit sab users par ek jaisa | `PDFSPROCKET_TRUST_PROXY=true` set hai aur Caddyfile me `header_up X-Forwarded-For {client_ip}` hai — dono already configured hain. |
| Kai tools "Unavailable" | Dependency missing. Docker image me Ghostscript/qpdf/LibreOffice/OCR installed hain; AI ke liye key chahiye; `html-to-pdf` by design off hai. |
| Disk full | `docker system df`, `docker image prune -f`. Job files 2 ghante baad apne aap clean hote hain. |
| Site purana dikhe | Build cache ya pull bhool gaye — `git pull` + `docker compose up -d --build`. |

---

## 10. Security / maintenance checklist

- [ ] Porkbun, RupeeCloud aur GitHub par **2FA ON**.
- [ ] `deploy/.env` sirf VPS par; GitHub par kabhi na aaye (`git check-ignore -v deploy/.env` verify kar chuke hain).
- [x] Port `8080` firewall me **band**; sirf `22/80/443` open (UFW).
- [x] SSH key-only login; password authentication off.
- [x] `unattended-upgrades` enabled (security patches automatic).
- [x] Docker log rotation (`10 MB × 3` per service).
- [x] HSTS, `X-Frame-Options`, request body cap Caddy me enabled.
- [x] 2 GB swap + `vm.swappiness=10` (heavy PDF jobs ke liye safety net).
- [x] journald cap `200 MB` + monthly Docker/image cleanup cron.
- [x] GitHub Actions uptime check har 15 min (`Uptime` workflow, `uptime` label issue).
- [ ] Caddy `caddy-data` volume ka backup/restore samajh lo (certificate yahin hai; khud renew bhi hoti hai).
- [ ] RupeeCloud snapshot ya weekly backup on karo.
- [ ] UptimeRobot/BetterStack se `https://pdfsprocket.com/health` monitor karo (email/SMS alerts ke liye).
- [ ] Contact email/CI already GitHub par clean hain — naya secret push karne se pehle `git status` dekho.
- [ ] GSC TXT record zinda rakho.

Mahine me ek baar:

```bash
apt update && apt upgrade -y
docker system df
docker image prune -f
docker compose ps
```

`docker compose ps` me dono containers `Up`/`healthy` hone chahiye. `web` unhealthy ho to `docker compose logs --tail=100 web` dekho.

VPS par ye system-level hardening already applied hai:

- 2 GB swap file (`/swap.img`) + `vm.swappiness=10`
- journald cap `200 MB` (`/etc/systemd/journald.conf.d/99-pdfsprocket.conf`)
- monthly cleanup (`/etc/cron.monthly/pdfsprocket-cleanup`): dangling images, old build cache, journal vacuum
- GitHub Actions `Uptime` workflow: har 15 min `/health` check; fail hone par `uptime` label wala issue khulta hai, recover hone par band ho jata hai

---

## 11. SEO after a content update

1. Google Search Console → **URL Inspection** → important URL paste karein → **Request Indexing**.
2. Bing Webmaster Tools → **Sitemaps** → `https://pdfsprocket.com/sitemap.xml` submit/re-submit karein.
3. IndexNow key file repo me hai: `apps/web/public/6653137c8f3142e2a1d003eb6845ebc1.txt`. Deploy ke baad changed URLs ping karein:

```bash
curl "https://api.indexnow.org/indexnow?url=https://pdfsprocket.com/compress-pdf&key=6653137c8f3142e2a1d003eb6845ebc1&keyLocation=https://pdfsprocket.com/6653137c8f3142e2a1d003eb6845ebc1.txt"
```

4. GSC/Bing me 1–7 din baad `site:pdfsprocket.com/compress-pdf` aur **Pages/Performance** report check karein.
5. GSC verification TXT record kabhi delete na karein.

---

## File reference

| File | Kaam |
|---|---|
| `deploy/docker-compose.yml` | App + Caddy stack, build args, volumes, healthcheck |
| `deploy/Caddyfile` | Auto HTTPS, www→apex redirect, proxy headers |
| `deploy/nginx.conf` | **Alternative** sample agar aap Caddy ki jagah nginx + certbot use karna chahein |
| `Dockerfile` | Production image (Ghostscript, qpdf, LibreOffice, OCR) |
| `.env.example` | Sab environment variables ka reference |

Bas VPS IP milte hi section 2 se 5 tak copy-paste kar do. Koi step me atak gaye to error/text bhej do — wahi se continue kar dunga.
