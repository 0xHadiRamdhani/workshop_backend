# 🚀 Workshop Backend - Complete Production Deployment Guide

## 📋 Table of Contents
- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Detailed Setup](#detailed-setup)
- [Security Configuration](#security-configuration)
- [Monitoring & Logging](#monitoring--logging)
- [Troubleshooting](#troubleshooting)
- [Maintenance](#maintenance)
- [Best Practices](#best-practices)

## 🔍 Overview

This guide provides a complete, production-ready deployment setup for the Workshop Management API using Docker containers. The setup includes:

- **Containerized Application**: Optimized Bun.js runtime
- **Reverse Proxy**: Nginx with SSL termination
- **Database**: SQLite with production optimizations
- **Monitoring**: Prometheus + Grafana stack
- **Security**: Rate limiting, security headers, access controls
- **Automation**: Deployment scripts and health checks

## 🛠️ Prerequisites

### System Requirements
- **OS**: Linux (Ubuntu 20.04+ recommended) or macOS
- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Memory**: Minimum 2GB RAM
- **Storage**: Minimum 10GB free space

### Network Requirements
- Port 80 (HTTP)
- Port 443 (HTTPS)
- Port 3000 (Application - internal)
- Port 9090 (Prometheus - optional)
- Port 3001 (Grafana - optional)

## ⚡ Quick Start

### 1. Clone and Setup
```bash
# Clone your repository
git clone <your-repo-url>
cd workshop_backend

# Make scripts executable
chmod +x *.sh

# Copy production environment
cp .env.production .env
```

### 2. Deploy Application
```bash
# Deploy everything
./deploy.sh production deploy

# Or step by step:
docker-compose up -d
```

### 3. Verify Deployment
```bash
# Run tests
./test-deployment.sh

# Check status
./deploy.sh production status

# View logs
./deploy.sh production logs
```

### 4. Access Your Application
- **API**: http://localhost:3000
- **Documentation**: http://localhost:3000/docs
- **Nginx Proxy**: http://localhost:80
- **Health Check**: http://localhost:3000/health

## 🔧 Detailed Setup

### Environment Configuration

#### 1. Update Environment Variables
Edit `.env` file with your settings:

```bash
# Critical - CHANGE THESE!
JWT_SECRET=your-super-secure-random-secret-min-32-chars
APP_URL=https://your-domain.com
CORS_ORIGIN=https://your-domain.com

# Optional - Update as needed
PORT=3000
NODE_ENV=production
LOG_LEVEL=info
GRAFANA_PASSWORD=secure-grafana-password
```

#### 2. Generate Secure JWT Secret
```bash
# Generate cryptographically secure secret
openssl rand -base64 64

# Or use the deployment script (auto-generates)
./deploy.sh production deploy
```

### SSL Certificate Setup

#### Option 1: Self-Signed (Development/Testing)
```bash
./generate-ssl.sh your-domain.com
```

#### Option 2: Let's Encrypt (Production)
```bash
# Install certbot
sudo apt install certbot

# Generate certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certificates
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ssl/key.pem
```

#### Option 3: Commercial SSL
```bash
# Place your certificates in ssl/ directory
ssl/
├── cert.pem      # Certificate
├── key.pem       # Private key
└── chain.pem     # Certificate chain (optional)
```

### Domain Configuration

#### 1. Update Nginx Configuration
Edit `nginx.conf`:
```nginx
server_name your-domain.com www.your-domain.com;
```

#### 2. DNS Setup
Configure your DNS records:
```
A     your-domain.com     → YOUR_SERVER_IP
A     www.your-domain.com → YOUR_SERVER_IP
```

#### 3. Firewall Configuration
```bash
# UFW (Ubuntu)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Or using iptables
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT
```

## 🔒 Security Configuration

### 1. Application Security
- **JWT Secret**: Use strong, random secret (min 32 characters)
- **CORS**: Restrict to your domain only
- **Rate Limiting**: Configured per endpoint
- **Input Validation**: Zod schemas implemented

### 2. Container Security
- **Non-root user**: Application runs as `elysia` user
- **Minimal base image**: Alpine Linux
- **Security updates**: Regular base image updates
- **Secret management**: Environment variables (not in images)

### 3. Network Security
- **Reverse proxy**: Nginx handles external traffic
- **SSL/TLS**: HTTPS encryption
- **Security headers**: XSS, CSRF protection
- **File access**: Restricted access to sensitive files

### 4. Monitoring Security
- **Health checks**: Isolated endpoints
- **Log sanitization**: Sensitive data filtered
- **Access logs**: Request/response monitoring

## 📊 Monitoring & Logging

### Prometheus Metrics
Access at: http://localhost:9090

Key metrics:
- Request rate and latency
- Error rates
- System resources
- Custom application metrics

### Grafana Dashboard
Access at: http://localhost:3001

Default credentials:
- Username: `admin`
- Password: `secure-grafana-password-change-this`

Pre-configured dashboards:
- Application performance
- System resources
- Error tracking

### Log Management
```bash
# View application logs
docker-compose logs -f app

# View nginx logs
docker-compose logs -f nginx

# View all logs
docker-compose logs

# Export logs
docker-compose logs > logs/export-$(date +%Y%m%d).log
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Container Won't Start
```bash
# Check logs
docker-compose logs app

# Check configuration
docker-compose config

# Rebuild containers
docker-compose down
docker-compose up --build -d
```

#### 2. Database Connection Issues
```bash
# Check database file permissions
docker-compose exec app ls -la /app/data/

# Check database integrity
docker-compose exec app sqlite3 /app/data/sqlite.db ".tables"

# Reset database (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d
```

#### 3. SSL Certificate Problems
```bash
# Test nginx configuration
docker-compose exec nginx nginx -t

# Check certificate validity
openssl x509 -in ssl/cert.pem -text -noout

# Renew Let's Encrypt
sudo certbot renew
```

#### 4. Performance Issues
```bash
# Check resource usage
docker stats

# Monitor response times
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/health

# Check database performance
docker-compose exec app sqlite3 /app/data/sqlite.db "PRAGMA integrity_check;"
```

### Log Analysis
```bash
# Find errors
docker-compose logs | grep -i error

# Monitor specific patterns
docker-compose logs -f | grep -E "(error|warning|critical)"

# Export for analysis
docker-compose logs > debug-$(date +%Y%m%d-%H%M%S).log
```

## 🔄 Maintenance

### Regular Updates
```bash
# Update base images
docker-compose pull
docker-compose up -d

# Update application
git pull origin main
./deploy.sh production update
```

### Backup Strategy
```bash
# Database backup
docker run --rm -v workshop_backend_sqlite_data:/data -v $(pwd):/backup alpine tar czf /backup/backup-$(date +%Y%m%d).tar.gz -C /data .

# Configuration backup
tar czf config-backup-$(date +%Y%m%d).tar.gz .env nginx.conf docker-compose.yml

# Full backup
./deploy.sh production backup
```

### Health Monitoring
```bash
# Automated health checks
*/5 * * * * curl -f http://localhost:3000/health || echo "Service down" | mail -s "Alert" admin@your-domain.com

# Resource monitoring
docker stats --no-stream
```

## 🎯 Best Practices

### 1. Security
- ✅ Use strong JWT secrets
- ✅ Enable HTTPS in production
- ✅ Regular security updates
- ✅ Monitor access logs
- ✅ Implement rate limiting

### 2. Performance
- ✅ Enable database optimizations
- ✅ Use connection pooling
- ✅ Implement caching strategies
- ✅ Monitor response times
- ✅ Optimize Docker images

### 3. Reliability
- ✅ Health checks on all services
- ✅ Graceful error handling
- ✅ Database backups
- ✅ Log rotation
- ✅ Automated deployments

### 4. Monitoring
- ✅ Application metrics
- ✅ System monitoring
- ✅ Error tracking
- ✅ Performance monitoring
- ✅ Alert notifications

## 📞 Support & Resources

### Documentation
- [ElysiaJS Documentation](https://elysiajs.com/)
- [Docker Documentation](https://docs.docker.com/)
- [Nginx Documentation](https://nginx.org/en/docs/)

### Community
- GitHub Issues: Report bugs and feature requests
- Discussions: Community support and questions

### Emergency Contacts
- System Administrator: admin@your-domain.com
- Development Team: dev@your-domain.com

---

## 🎉 Deployment Complete!

Your Workshop Management API is now production-ready with enterprise-grade deployment infrastructure. The setup provides:

- **High Availability**: Container orchestration with health checks
- **Security**: Multi-layer security with SSL, rate limiting, and access controls
- **Monitoring**: Comprehensive observability with Prometheus and Grafana
- **Scalability**: Ready for horizontal scaling with load balancers
- **Maintainability**: Automated deployments and easy rollbacks

Happy deploying! 🚀

---

*Last updated: December 2024*  
*Version: 1.0.0*