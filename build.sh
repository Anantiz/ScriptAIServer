#!/bin/sh

# Create certs directory if it doesn't exist
mkdir -p ./certs

# Generate self-signed certificates if they don't exist
if [ ! -f ./certs/privkey.pem ] || [ ! -f ./certs/fullchain.pem ]; then
    openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
        -keyout ./certs/privkey.pem \
        -out ./certs/fullchain.pem \
        -subj "/C=US/ST=California/L=San Francisco/O=Company Name/OU=Org/CN=localhost"

    # Set appropriate permissions for the private key
    chmod 600 ./certs/privkey.pem

    echo "SSL certificates generated successfully in ./certs directory:"
    echo "- fullchain.pem (certificate chain)"
    echo "- privkey.pem (private key)"
fi

# Load .env file if it exists
if [ -f .env ]; then
    # More robust filtering: remove comments and empty lines, handle inline comments
    set -a  # automatically export all variables
    . ./.env  # source the file directly
    set +a  # disable automatic export
fi

# Delete old docker containers and images
docker compose down --remove-orphans

# Build docker compose
docker compose up -d --build
echo "Docker containers started successfully."