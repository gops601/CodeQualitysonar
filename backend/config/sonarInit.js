const axios = require('axios');
const fs = require('fs');
const path = require('path');

const SONAR_HOST = process.env.SONAR_HOST || 'http://sonarqube:9000';
const SONAR_PASSWORD = process.env.SONAR_PASSWORD || 'SonarAdminSecret2026';
const ENV_PATH = path.join(__dirname, '../.env');

// Helper to update both process.env and the actual .env file on disk
function updateEnv(key, value) {
  process.env[key] = value;
  if (!fs.existsSync(ENV_PATH)) {
    console.warn(`⚠️ .env file not found at ${ENV_PATH}, skipping persistence.`);
    return;
  }
  try {
    let content = fs.readFileSync(ENV_PATH, 'utf-8');
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${value}`);
    } else {
      content += `\n${key}=${value}`;
    }
    fs.writeFileSync(ENV_PATH, content, 'utf-8');
    console.log(`💾 Persisted ${key} to .env file.`);
  } catch (err) {
    console.error(`❌ Failed to write ${key} to .env:`, err.message);
  }
}

// Function to wait for an HTTP endpoint to be up
async function waitForHost(url, timeoutMs = 300000) {
  const start = Date.now();
  console.log(`⏳ Waiting for service at ${url}...`);
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await axios.get(url, { timeout: 2000 });
      if (url.includes('/api/system/status')) {
        if (res.data && res.data.status === 'UP') {
          console.log(`✅ SonarQube is fully UP!`);
          return true;
        }
        console.log(`⏳ SonarQube status is '${res.data?.status || 'starting'}'. Waiting...`);
      } else {
        console.log(`✅ Service at ${url} is up!`);
        return true;
      }
    } catch (err) {
      // ignore and sleep
    }
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error(`Timeout waiting for service at ${url}`);
}

async function initializeSecurity() {
  try {
    // 1. Check Gitea Token if mounted
    const giteaTokenPath = '/gitea_data/gitea_token.txt';
    if (fs.existsSync(giteaTokenPath)) {
      try {
        const token = fs.readFileSync(giteaTokenPath, 'utf-8').trim();
        if (token && token !== process.env.GIT_LOCAL_TOKEN) {
          console.log(`🔑 Found Gitea Token in volume.`);
          updateEnv('GIT_LOCAL_TOKEN', token);
        }
      } catch (err) {
        console.error(`❌ Failed to read Gitea token from volume:`, err.message);
      }
    }

    // 2. Wait for SonarQube to start
    await waitForHost(`${SONAR_HOST}/api/system/status`);

    // 3. Authenticate / Change default password
    console.log(`🔒 Checking SonarQube password security...`);
    let isDefaultPassword = false;
    try {
      // Try to login and change password using default admin/admin
      const basicAuth = Buffer.from('admin:admin').toString('base64');
      await axios.post(`${SONAR_HOST}/api/users/change_password`, null, {
        headers: { Authorization: `Basic ${basicAuth}` },
        params: {
          login: 'admin',
          previousPassword: 'admin',
          password: SONAR_PASSWORD
        }
      });
      isDefaultPassword = true;
      console.log(`✅ Default admin password changed successfully to configured SONAR_PASSWORD.`);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        console.log(`ℹ️ Default password already changed or invalid. Skipping change password.`);
      } else {
        console.error(`❌ Error during SonarQube password check:`, err.message);
      }
    }

    // 4. Generate/Validate SonarQube API Token
    let tokenValid = false;
    const currentToken = process.env.SONAR_TOKEN;
    if (currentToken) {
      try {
        const tokenAuth = Buffer.from(`${currentToken}:`).toString('base64');
        await axios.get(`${SONAR_HOST}/api/users/current`, {
          headers: { Authorization: `Basic ${tokenAuth}` }
        });
        tokenValid = true;
        console.log(`✅ SonarQube token is valid.`);
      } catch (err) {
        console.log(`⚠️ Existing SonarQube token is invalid or unauthorized.`);
      }
    }

    if (!tokenValid) {
      console.log(`🔑 Generating new SonarQube API Token...`);
      const adminAuth = Buffer.from(`admin:${SONAR_PASSWORD}`).toString('base64');
      try {
        const tokenName = `CodeQualityToken-${Date.now()}`;
        const { data } = await axios.post(`${SONAR_HOST}/api/user_tokens/generate`, null, {
          headers: { Authorization: `Basic ${adminAuth}` },
          params: { name: tokenName, type: 'USER_TOKEN' }
        });
        if (data && data.token) {
          console.log(`✅ Successfully generated new SonarQube API Token.`);
          updateEnv('SONAR_TOKEN', data.token);
        }
      } catch (err) {
        console.error(`❌ Failed to generate SonarQube API Token:`, err.response?.data || err.message);
      }
    }

    // 5. Setup Custom Quality Gate
    console.log(`🛡️ Configuring 'CodeQuality Gate' in SonarQube...`);
    const adminAuth = Buffer.from(`admin:${SONAR_PASSWORD}`).toString('base64');
    let gateExists = false;
    try {
      await axios.get(`${SONAR_HOST}/api/qualitygates/show`, {
        headers: { Authorization: `Basic ${adminAuth}` },
        params: { name: 'CodeQuality Gate' }
      });
      gateExists = true;
      console.log(`✅ Quality Gate 'CodeQuality Gate' already exists.`);
    } catch (err) {
      if (err.response?.status === 404) {
        console.log(`ℹ️ Quality Gate 'CodeQuality Gate' not found. Creating it...`);
      } else {
        console.warn(`⚠️ Error checking Quality Gate:`, err.message);
      }
    }

    if (!gateExists) {
      try {
        await axios.post(`${SONAR_HOST}/api/qualitygates/create`, null, {
          headers: { Authorization: `Basic ${adminAuth}` },
          params: { name: 'CodeQuality Gate' }
        });
        console.log(`✅ Successfully created Quality Gate 'CodeQuality Gate'.`);

        const conditions = [
          { metric: 'bugs', op: 'GT', error: '0' },
          { metric: 'vulnerabilities', op: 'GT', error: '0' },
          { metric: 'duplicated_lines_density', op: 'GT', error: '5' },
          { metric: 'reliability_rating', op: 'GT', error: '1' },
          { metric: 'security_rating', op: 'GT', error: '1' },
          { metric: 'sqale_rating', op: 'GT', error: '1' }
        ];

        for (const cond of conditions) {
          try {
            await axios.post(`${SONAR_HOST}/api/qualitygates/create_condition`, null, {
              headers: { Authorization: `Basic ${adminAuth}` },
              params: {
                gateName: 'CodeQuality Gate',
                metric: cond.metric,
                op: cond.op,
                error: cond.error
              }
            });
            console.log(`   - Added condition: ${cond.metric} ${cond.op} ${cond.error}`);
          } catch (cErr) {
            console.error(`   ❌ Failed to add condition ${cond.metric}:`, cErr.response?.data || cErr.message);
          }
        }
      } catch (err) {
        console.error(`❌ Failed to create Quality Gate 'CodeQuality Gate':`, err.response?.data || err.message);
      }
    }

    // Always ensure it is set as the default gate
    try {
      await axios.post(`${SONAR_HOST}/api/qualitygates/set_as_default`, null, {
        headers: { Authorization: `Basic ${adminAuth}` },
        params: { name: 'CodeQuality Gate' }
      });
      console.log(`✅ Set 'CodeQuality Gate' as default Quality Gate.`);
    } catch (err) {
      console.error(`❌ Failed to set default Quality Gate:`, err.response?.data || err.message);
    }
  } catch (err) {
    console.error(`❌ SonarQube security initialization failed:`, err.message);
  }
}

module.exports = { initializeSecurity };
