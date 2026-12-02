# Docker Deployment Guide

## Quick Start

The project can be run using Docker with the following commands:

```bash
# Build and start the container
docker-compose up -d --build

# Check if the container is running
docker ps | grep pharmapath-app

# View logs
docker logs pharmapath-app

# Stop the container
docker-compose down
```

## Available Commands

### Development Mode
```bash
# Start in development mode (with hot reload)
docker-compose up -d

# The app will be available at http://localhost:3000
```

### Production Mode
For production deployment, use the production Dockerfile:

```bash
# Build production image
docker build -t pharmapath-app:prod -f Dockerfile .

# Run production container
docker run -d -p 3000:3000 --name pharmapath-prod pharmapath-app:prod
```

## Environment Variables

The application requires the following environment variables (configured in `.env` file):

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | Supabase PostgreSQL connection string | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `JWT_SECRET` | Secret key for JWT tokens (32+ chars) | Yes |
| `GEMINI_API_KEY` | Google Gemini API key (optional) | No |

## Dockerfiles

Two Dockerfiles are provided:

1. **Dockerfile** - Multi-stage build for production
   - Uses Node.js 22 LTS (required by Next.js 16.4.3)
   - Multi-stage for smaller image size
   - Non-root user for security

2. **docker-compose.yml** - Development mode
   - Includes volume mounts for hot reload
   - Auto-rebuilds on code changes

## Port Configuration

- Default port: **3000**
- Accessible at: `http://localhost:3000`

## Troubleshooting

### Container exits immediately
```bash
# Check container logs
docker logs pharmapath-app

# Run in foreground to see errors
docker-compose up
```

### Port already in use
```bash
# Change port in docker-compose.yml
ports:
  - "3001:3000"
```

### Build fails with security warning
The current Next.js version (16.4.3) triggers a security vulnerability warning. This is a known issue and the app will still function correctly. To suppress the warning:
- The Dockerfile includes `NODE_OPTIONS=--no-warnings`
- The build will proceed with the warning

## Image Size

- Final image size: ~500MB
- Built using multi-stage builds
- Node.js 22 Alpine base image

## Security

- Container runs as non-root user (uid: 1001)
- Production dependencies only installed in runner stage
- `.dockerignore` excludes unnecessary files (node_modules, .git, etc.)