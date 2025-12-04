# Workshop Backend - Deployment Guide

## 🚀 Quick Start

```bash
# Clone repository
git clone <your-repo-url>
cd workshop_backend

# Make deployment script executable
chmod +x deploy.sh

# Deploy to production
./deploy.sh production deploy
```

## 📋 Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- Git
- OpenSSL (for generating secure secrets)

## 🔧 Configuration

### 1. Environment Variables

Copy the production environment file:
```bash
cp .env.production .env
```

Edit the `.env` file and update these critical values:
- `JWT_SECRET`: Generate a secure random string
- `APP_URL`: Your domain URL
- `CORS_ORIGIN`: Your frontend domain

### 2. SSL Certificates (Optional)

For HTTPS, place your SSL certificates in the `ssl/` directory:
```bash
ssl/
├── cert.pem      # SSL certificate
├── key.pem       # Private key
└── chain.pem     # Certificate chain (optional)
```

### 3. Domain Configuration

Update `nginx.conf` with your domain:
```nginx
server_name your-domain.com www.your-domain.com;
```

## 🐳 Docker Deployment

### Basic Deployment
```bash
# Build and start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### With Monitoring
```bash
# Deploy with Prometheus and Grafana
docker-compose --profile monitoring up -d

# Access Grafana at http://localhost:3001
# Default credentials: admin / secure-grafana-password-change-this
```

## 🚀 Deployment Script Usage

Our deployment script provides easy commands for common operations:

```bash
# Deploy application
./deploy.sh production deploy

# Stop services
./deploy.sh production stop

# Restart services
./deploy.sh production restart

# Update deployment (git pull + restart)
./deploy.sh production update

# View logs
./deploy.sh production logs

# Check service status
./deploy.sh production status

# Clean up everything
./deploy.sh production cleanup
```

## 🔍 Health Checks

The application includes health checks:

- Application Health: `http://localhost:3000/health`
- Nginx Status: `http://localhost:80`
- Docker Health: `docker-compose ps`

## 📊 Monitoring

### Prometheus Metrics
Available at: `http://localhost:9090`

### Grafana Dashboard
Available at: `http://localhost:3001`

Default login:
- Username: `admin`
- Password: `secure-grafana-password-change-this` (change in `.env`)

### Application Logs
```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f app
docker-compose logs -f nginx
```

## 🔒 Security

### Built-in Security Features

1. **Rate Limiting**: Configured in nginx
   - API endpoints: 100 requests/second
   - Auth endpoints: 5 requests/second

2. **Security Headers**: Automatically added by nginx
   - X-Frame-Options
   - X-Content-Type-Options
   - X-XSS-Protection
   - Strict-Transport-Security (HTTPS only)

3. **File Access Protection**: 
   - Blocks access to `.env`, `.log`, `.sqlite` files
   - Prevents directory traversal

4. **Non-root Container**: Application runs as non-root user

### Security Checklist

- [ ] Change default JWT secret in `.env`
- [ ] Change Grafana password
- [ ] Configure SSL certificates
- [ ] Update CORS origins
- [ ] Review nginx configuration
- [ ] Set up firewall rules
- [ ] Configure automated backups

## 🔄 Database Management

### Automatic Backups
The SQLite database is stored in a Docker volume for persistence:
```bash
# Backup database
docker run --rm -v workshop_backend_sqlite_data:/data -v $(pwd):/backup alpine tar czf /backup/backup.tar.gz -C /data .

# Restore database
docker run --rm -v workshop_backend_sqlite_data:/data -v $(pwd):/backup alpine tar xzf /backup/backup.tar.gz -C /data
```

### Database Migration
Migrations run automatically on container start. To run manually:
```bash
docker-compose exec app bun run db:migrate
```

## 🚨 Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Check what's using port 3000
   sudo lsof -i :3000
   
   # Or use different ports in docker-compose.yml
   ```

2. **Permission Denied**
   ```bash
   # Make deploy script executable
   chmod +x deploy.sh
   ```

3. **Database Issues**
   ```bash
   # Check database permissions
   docker-compose exec app ls -la /app/data/
   
   # Reset database (WARNING: This will delete all data)
   docker-compose down -v
   docker-compose up -d
   ```

4. **SSL Certificate Issues**
   ```bash
   # Test SSL configuration
   docker-compose exec nginx nginx -t
   ```

### Viewing Logs
```bash
# Application logs
docker-compose logs app

# Nginx logs
docker-compose logs nginx

# All services
docker-compose logs
```

## 📈 Performance Tuning

### Nginx Tuning
Edit `nginx.conf` to adjust:
- Worker connections
- Buffer sizes
- Timeout values
- Compression settings

### Application Tuning
Environment variables to adjust:
- `API_RATE_LIMIT`: Request rate limiting
- `API_TIMEOUT`: Request timeout
- `BCRYPT_ROUNDS`: Password hashing rounds

## 🔄 CI/CD Integration

### GitHub Actions Example
```yaml
name: Deploy to Production
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to server
        run: |
          ssh user@your-server 'cd /path/to/app && ./deploy.sh production update'
```

## 📞 Support

For issues and questions:
1. Check the logs: `./deploy.sh production logs`
2. Check service status: `./deploy.sh production status`
3. Review this documentation
4. Check GitHub issues

## 📝 License

This deployment configuration is part of the Workshop Management API project.