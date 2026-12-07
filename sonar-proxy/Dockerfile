FROM nginx:alpine

# Install openssl to allow self-signed certificate generation on startup
RUN apk add --no-cache openssl

# Copy configuration and entrypoint script
COPY sonar-proxy.conf /etc/nginx/conf.d/default.conf
COPY entrypoint.sh /entrypoint.sh

# Make entrypoint executable
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
