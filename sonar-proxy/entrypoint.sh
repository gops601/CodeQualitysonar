#!/bin/sh

# Generate a self-signed certificate if it does not exist
if [ ! -f /etc/nginx/ssl/sonar.crt ]; then
  echo "Generating self-signed SSL/TLS certificate for localhost..."
  mkdir -p /etc/nginx/ssl
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/sonar.key \
    -out /etc/nginx/ssl/sonar.crt \
    -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"
fi

# Execute Nginx in the foreground
exec nginx -g "daemon off;"
