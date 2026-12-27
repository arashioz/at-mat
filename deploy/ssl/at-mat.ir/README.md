# SSL for at-mat.ir (production)

Place **only on the server** (never commit):

- `fullchain.pem` — leaf cert + chain (all `BEGIN CERTIFICATE` blocks)
- `privkey.pem` — private key (`chmod 600`)

Then recreate nginx:

```sh
cd /path/to/appications
docker compose up -d nginx --force-recreate
docker exec atmat-nginx ls -la /etc/ssl/at-mat.ir/
docker exec atmat-nginx nginx -t
```