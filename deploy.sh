#!/bin/bash

# Workshop Backend Deployment Script
# Usage: ./deploy.sh [environment] [action]

set -e

# Configuration
ENVIRONMENT=${1:-production}
ACTION=${2:-deploy}
PROJECT_NAME="workshop-backend"
DOCKER_COMPOSE_FILE="docker-compose.yml"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker and Docker Compose are installed
check_dependencies() {
    log_info "Checking dependencies..."
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    
    log_success "All dependencies are installed"
}

# Create necessary directories
create_directories() {
    log_info "Creating necessary directories..."
    
    mkdir -p logs/nginx
    mkdir -p ssl
    mkdir -p data
    
    log_success "Directories created"
}

# Set up environment variables
setup_environment() {
    log_info "Setting up environment variables..."
    
    if [ ! -f .env ]; then
        if [ -f .env.example ]; then
            cp .env.example .env
            log_warning "Created .env file from .env.example. Please update the values."
            log_warning "Important: Change JWT_SECRET to a secure random value!"
        else
            log_error ".env.example file not found"
            exit 1
        fi
    else
        log_info "Using existing .env file"
    fi
}

# Generate secure JWT secret
generate_jwt_secret() {
    log_info "Generating secure JWT secret..."
    
    if grep -q "your-super-secret-jwt-key-change-this-in-production" .env; then
        JWT_SECRET=$(openssl rand -base64 32)
        sed -i "s/your-super-secret-jwt-key-change-this-in-production/$JWT_SECRET/g" .env
        log_success "JWT secret generated and updated"
    else
        log_info "JWT secret already configured"
    fi
}

# Build and deploy
deploy() {
    log_info "Starting deployment for $ENVIRONMENT environment..."
    
    # Pull latest images
    log_info "Pulling latest images..."
    docker-compose pull
    
    # Build the application
    log_info "Building application..."
    docker-compose build --no-cache
    
    # Start services
    log_info "Starting services..."
    docker-compose up -d
    
    # Wait for services to be ready
    log_info "Waiting for services to be ready..."
    sleep 10
    
    # Check health
    check_health
    
    log_success "Deployment completed successfully!"
}

# Check health of services
check_health() {
    log_info "Checking service health..."
    
    # Check main application
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Application is healthy"
    else
        log_error "Application health check failed"
        show_logs
        exit 1
    fi
    
    # Check nginx
    if curl -f http://localhost:80 > /dev/null 2>&1; then
        log_success "Nginx is running"
    else
        log_warning "Nginx might not be fully configured (SSL certificates needed)"
    fi
}

# Show logs
show_logs() {
    log_info "Showing recent logs..."
    docker-compose logs --tail=50
}

# Stop services
stop() {
    log_info "Stopping services..."
    docker-compose down
    log_success "Services stopped"
}

# Restart services
restart() {
    log_info "Restarting services..."
    docker-compose restart
    log_success "Services restarted"
}

# Update deployment
update() {
    log_info "Updating deployment..."
    
    # Pull latest changes
    git pull origin main
    
    # Rebuild and restart
    docker-compose build --no-cache
    docker-compose up -d
    
    log_success "Update completed"
}

# Clean up
cleanup() {
    log_info "Cleaning up..."
    docker-compose down -v
    docker system prune -f
    log_success "Cleanup completed"
}

# Show status
status() {
    log_info "Service status:"
    docker-compose ps
}

# Main execution
main() {
    echo "========================================="
    echo " Workshop Backend Deployment Script"
    echo " Environment: $ENVIRONMENT"
    echo " Action: $ACTION"
    echo "========================================="
    
    case $ACTION in
        "deploy"|"start")
            check_dependencies
            create_directories
            setup_environment
            generate_jwt_secret
            deploy
            ;;
        "stop")
            stop
            ;;
        "restart")
            restart
            ;;
        "update")
            update
            ;;
        "logs")
            show_logs
            ;;
        "status")
            status
            ;;
        "cleanup")
            cleanup
            ;;
        *)
            echo "Usage: $0 [environment] [action]"
            echo ""
            echo "Environments:"
            echo "  production    Deploy to production (default)"
            echo "  development   Deploy to development"
            echo ""
            echo "Actions:"
            echo "  deploy        Deploy the application"
            echo "  start         Start services"
            echo "  stop          Stop services"
            echo "  restart       Restart services"
            echo "  update        Update and restart"
            echo "  logs          Show logs"
            echo "  status        Show status"
            echo "  cleanup       Clean up everything"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"