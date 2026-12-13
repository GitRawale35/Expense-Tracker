# PocketWise Docker Deployment

## Local Docker deployment

```powershell
cd C:\Users\HP\Desktop\MerStackProject\Mernstack\Mernstack\expense-tracker
Copy-Item .env.example .env
# Replace JWT_SECRET with a random value of at least 32 characters.
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f
```

Open:

- Application: http://localhost
- Health: http://localhost/health

Commands:

```powershell
docker compose down
docker compose restart
docker compose restart mongo
docker compose build --no-cache
docker compose up -d --build
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f mongo
docker compose down --volumes  # deletes MongoDB data; use only intentionally
```

Do not run `docker compose down --volumes` unless you intend to delete the `pocketwise-mongo-data` volume.

## AWS EC2 deployment

Launch an Ubuntu EC2 instance, allow ports 22, 80, and 443 in its security group, and connect with SSH.

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo ${UBUNTU_CODENAME:-$VERSION_CODENAME}) stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker $USER
newgrp docker

git clone <repository-url>
cd <repository-directory>
cp .env.example .env
```

Set `.env` for the server:

```dotenv
JWT_SECRET=<long-random-secret-at-least-32-characters>
CLIENT_URL=http://<EC2-PUBLIC-IP>,https://your-domain.example
MONGO_URI=mongodb://mongo:27017/expense_tracker
PORT=5000
VITE_API_URL=/api
```

Use a domain by adding `https://your-domain.example` to `CLIENT_URL`.

```bash
docker compose build
docker compose up -d
docker compose ps
curl http://localhost/health
```

Open `http://<EC2-PUBLIC-IP>` or `https://your-domain.example`.

## HTTPS with host Nginx and Certbot

The container frontend already serves HTTP on port 80. On EC2, optionally install host Nginx as a TLS reverse proxy:

```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx
sudo tee /etc/nginx/sites-available/pocketwise >/dev/null <<'EOF'
server {
    listen 80;
    server_name your-domain.example;

    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
sudo ln -sf /etc/nginx/sites-available/pocketwise /etc/nginx/sites-enabled/pocketwise
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.example
```

After enabling HTTPS, set `CLIENT_URL` to `https://your-domain.example` and rebuild/recreate the backend:

```bash
docker compose up -d --build backend
```

## Updating after code changes

```bash
git pull
docker compose build
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
```

## MongoDB persistence

MongoDB uses the named Docker volume `pocketwise-mongo-data` mounted at `/data/db`. Container restarts and recreations preserve the data. MongoDB has no published host port and is reachable only by Compose services. Back up data on EC2:

```bash
docker exec pocketwise-mongo-compose mongodump --db expense_tracker --archive=/data/db/expense_tracker.archive
docker cp pocketwise-mongo-compose:/data/db/expense_tracker.archive ./expense_tracker.archive
```

For production authentication, provision MongoDB credentials before the volume is initialized and update `MONGO_URI` plus MongoDB environment variables. Do not publish MongoDB port 27017 publicly.
