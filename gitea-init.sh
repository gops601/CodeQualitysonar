#!/bin/sh
echo "⏳ Gitea initialization script starting..."

# Function to check if Gitea is ready
wait_for_gitea() {
  echo "⏳ Waiting for Gitea web server to start..."
  while ! curl -s -f http://localhost:3000 > /dev/null; do
    sleep 2
  done
  echo "✅ Gitea web server is up!"
}

# Run in background to not block Gitea startup
(
  wait_for_gitea

  echo "👤 Checking and creating Gitea admin user..."
  # Try to create Gitea admin user as 'git' user
  su git -c "gitea admin user create \
    --config /data/gitea/conf/app.ini \
    --username '$GIT_LOCAL_USER' \
    --password '$GIT_LOCAL_PASSWORD' \
    --email admin@gitea.local \
    --admin \
    --must-change-password=false" 2>/dev/null

  # Generate token if not already generated
  if [ ! -f /data/gitea_token.txt ]; then
    echo "🔑 Generating Gitea API Token..."
    # Generate a unique token name using epoch timestamp
    TOKEN_NAME="CodeQualityToken-$(date +%s)"
    TOKEN=$(su git -c "gitea admin user generate-access-token --config /data/gitea/conf/app.ini --username '$GIT_LOCAL_USER' --token-name '$TOKEN_NAME' --raw" 2>/dev/null)
    
    if [ -n "$TOKEN" ]; then
      echo "$TOKEN" > /data/gitea_token.txt
      # Ensure token file is owned by the git user
      chown git:git /data/gitea_token.txt
      echo "✅ Gitea API Token generated and saved to /data/gitea_token.txt"
    else
      echo "❌ Failed to generate Gitea API Token."
    fi
  else
    echo "✅ Gitea API Token already exists in /data/gitea_token.txt"
  fi
) &
