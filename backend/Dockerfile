FROM node:20-bullseye-slim

# Install Java 17 (required for sonar-scanner), git, curl, unzip
RUN apt-get update && apt-get install -y \
    openjdk-17-jre-headless \
    git \
    curl \
    unzip \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Set JAVA_HOME
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH="$PATH:$JAVA_HOME/bin"

# Install sonar-scanner CLI
ARG SONAR_SCANNER_VERSION=5.0.1.3006
RUN curl -sSLo /tmp/sonar-scanner.zip \
    "https://binaries.sonarsource.com/Distribution/sonar-scanner-cli/sonar-scanner-cli-${SONAR_SCANNER_VERSION}-linux.zip" \
    && unzip /tmp/sonar-scanner.zip -d /opt/ \
    && mv /opt/sonar-scanner-${SONAR_SCANNER_VERSION}-linux /opt/sonar-scanner \
    && ln -s /opt/sonar-scanner/bin/sonar-scanner /usr/local/bin/sonar-scanner \
    && rm /tmp/sonar-scanner.zip

ENV PATH="$PATH:/opt/sonar-scanner/bin"

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

# Create directories
RUN mkdir -p /app/sonarReport /tmp/codeq_repos

EXPOSE 5000
CMD ["node", "server.js"]
