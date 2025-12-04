#!/bin/bash

# SSL Certificate Generation Script
# Usage: ./generate-ssl.sh [domain]

set -e

DOMAIN=${1:-localhost}
CERT_DIR="ssl"
DAYS=365

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Create SSL directory
mkdir -p $CERT_DIR

log_info "Generating SSL certificate for domain: $DOMAIN"

# Generate private key
log_info "Generating private key..."
openssl genrsa -out $CERT_DIR/key.pem 2048

# Generate certificate signing request
log_info "Generating certificate signing request..."
openssl req -new -key $CERT_DIR/key.pem -out $CERT_DIR/cert.csr -subj "/C=ID/ST=Jakarta/L=Jakarta/O=Workshop/CN=$DOMAIN"

# Generate self-signed certificate
log_info "Generating self-signed certificate..."
openssl x509 -req -days $DAYS -in $CERT_DIR/cert.csr -signkey $CERT_DIR/key.pem -out $CERT_DIR/cert.pem

# Clean up CSR
rm $CERT_DIR/cert.csr

# Set proper permissions
chmod 600 $CERT_DIR/key.pem
chmod 644 $CERT_DIR/cert.pem

log_success "SSL certificate generated successfully!"
log_info "Certificate location: $CERT_DIR/cert.pem"
log_info "Private key location: $CERT_DIR/key.pem"
log_info "Valid for: $DAYS days"

# Update nginx configuration
if [ -f nginx.conf ]; then
    log_info "Updating nginx configuration..."
    sed -i "s/# ssl_certificate/ssl_certificate/g" nginx.conf
    sed -i "s/# ssl_certificate_key/ssl_certificate_key/g" nginx.conf
    log_success "Nginx configuration updated"
fi

echo ""
echo "⚠️  WARNING: This is a self-signed certificate!"
echo "   For production, use a certificate from a trusted CA (Let's Encrypt, etc.)"
echo ""
echo "📋 Next steps:"
echo "   1. Update your domain in nginx.conf"
echo "   2. Restart the services: ./deploy.sh production restart"
echo "   3. Test HTTPS: https://$DOMAIN"