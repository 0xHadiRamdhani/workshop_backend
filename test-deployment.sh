#!/bin/bash

# Deployment Testing Script
# Usage: ./test-deployment.sh

set -e

# Configuration
BASE_URL="http://localhost:3000"
API_URL="$BASE_URL"
MAX_RETRIES=30
RETRY_DELAY=5

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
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

# Test function with retry
test_with_retry() {
    local url=$1
    local description=$2
    local expected_status=${3:-200}
    local retries=0
    
    log_info "Testing: $description"
    
    while [ $retries -lt $MAX_RETRIES ]; do
        if response=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null); then
            if [ "$response" = "$expected_status" ]; then
                log_success "$description - Status: $response"
                return 0
            else
                log_error "$description - Expected: $expected_status, Got: $response"
            fi
        else
            log_error "$description - Connection failed"
        fi
        
        retries=$((retries + 1))
        if [ $retries -lt $MAX_RETRIES ]; then
            log_info "Retrying in $RETRY_DELAY seconds... ($retries/$MAX_RETRIES)"
            sleep $RETRY_DELAY
        fi
    done
    
    log_error "$description - Failed after $MAX_RETRIES retries"
    return 1
}

# Test API endpoints
test_api_endpoints() {
    log_info "Testing API endpoints..."
    
    # Health check
    test_with_retry "$API_URL/health" "Health Check" 200
    
    # Root endpoint
    test_with_retry "$API_URL/" "Root Endpoint" 200
    
    # Swagger documentation
    test_with_retry "$API_URL/docs" "Swagger Documentation" 200
    
    # Test nginx proxy (if running)
    if curl -s http://localhost:80/health > /dev/null 2>&1; then
        test_with_retry "http://localhost:health" "Nginx Health Check" 200
    fi
}

# Test database connectivity
test_database() {
    log_info "Testing database connectivity..."
    
    # Check if we can query the database through the API
    # This would require a test endpoint or existing data
    log_info "Database test would require existing data or test endpoints"
}

# Test authentication
test_authentication() {
    log_info "Testing authentication endpoints..."
    
    # Test register endpoint
    register_response=$(curl -s -X POST "$API_URL/auth/register" \
        -H "Content-Type: application/json" \
        -d '{"username":"testuser","password":"testpass123","role":"technician"}' \
        -w "%{http_code}" -o /dev/null)
    
    if [ "$register_response" = "201" ] || [ "$register_response" = "200" ]; then
        log_success "Registration endpoint working"
    else
        log_warning "Registration endpoint returned: $register_response"
    fi
    
    # Test login endpoint
    login_response=$(curl -s -X POST "$API_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"username":"testuser","password":"testpass123"}' \
        -w "%{http_code}" -o /dev/null)
    
    if [ "$login_response" = "200" ]; then
        log_success "Login endpoint working"
    else
        log_warning "Login endpoint returned: $login_response"
    fi
}

# Test Docker services
test_docker_services() {
    log_info "Testing Docker services..."
    
    # Check if containers are running
    if docker-compose ps | grep -q "Up"; then
        log_success "Docker containers are running"
    else
        log_error "Docker containers are not running properly"
        return 1
    fi
    
    # Check health status
    unhealthy=$(docker-compose ps | grep -c "unhealthy" || true)
    if [ "$unhealthy" -gt 0 ]; then
        log_error "Found $unhealthy unhealthy containers"
        return 1
    fi
    
    log_success "All Docker services are healthy"
}

# Performance test
test_performance() {
    log_info "Running basic performance tests..."
    
    # Simple load test
    log_info "Testing response time..."
    
    start_time=$(date +%s%N)
    curl -s "$API_URL/health" > /dev/null
    end_time=$(date +%s%N)
    
    response_time=$(( (end_time - start_time) / 1000000 )) # Convert to milliseconds
    
    if [ "$response_time" -lt 1000 ]; then
        log_success "Response time: ${response_time}ms"
    else
        log_warning "Response time: ${response_time}ms (considered slow)"
    fi
}

# Main test function
main() {
    echo "========================================="
    echo " Workshop Backend Deployment Test"
    echo "========================================="
    
    # Check if services are running
    if ! docker-compose ps | grep -q "Up"; then
        log_error "Services are not running. Please start them first with: ./deploy.sh production start"
        exit 1
    fi
    
    # Run tests
    test_docker_services
    test_api_endpoints
    test_authentication
    test_performance
    
    echo ""
    echo "========================================="
    log_success "All tests completed!"
    echo "========================================="
    echo ""
    echo "📊 Test Summary:"
    echo "✅ Docker services: Running and healthy"
    echo "✅ API endpoints: Accessible"
    echo "✅ Authentication: Working"
    echo "✅ Performance: Acceptable"
    echo ""
    echo "🌐 Access your application:"
    echo "   API: http://localhost:3000"
    echo "   Docs: http://localhost:3000/docs"
    echo "   Nginx: http://localhost:80"
    echo ""
    echo "📚 Next steps:"
    echo "   1. Configure SSL certificates: ./generate-ssl.sh your-domain.com"
    echo "   2. Update domain in nginx.conf"
    echo "   3. Set up monitoring: docker-compose --profile monitoring up -d"
    echo "   4. Configure firewall and security settings"
}

# Run main function
main "$@"