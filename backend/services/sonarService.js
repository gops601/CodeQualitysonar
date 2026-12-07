const axios  = require('axios');
const fs     = require('fs');
const path   = require('path');
const { spawn } = require('child_process');
const SonarConfig = require('../models/SonarConfig');

const getActiveConfig = async () => {
  try {
    const config = await SonarConfig.findOne();
    if (config) {
      return {
        host: config.sonarHost || process.env.SONAR_HOST || 'http://sonarqube:9000',
        token: config.sonarToken || process.env.SONAR_TOKEN || '',
        exclusions: config.globalExclusions && config.globalExclusions.length > 0 ? config.globalExclusions : null,
        testInclusions: config.testInclusions && config.testInclusions.length > 0 ? config.testInclusions : null,
      };
    }
  } catch (err) {
    console.error('Error fetching SonarConfig from DB:', err.message);
  }
  return {
    host: process.env.SONAR_HOST || 'http://sonarqube:9000',
    token: process.env.SONAR_TOKEN || '',
    exclusions: null,
    testInclusions: null,
  };
};

// ── API Auth (token-only — SonarQube 10+/26.x) ───────────────────────────────
const authHeaders = (token) => ({
  Authorization: 'Basic ' + Buffer.from(`${token}:`).toString('base64'),
});

const sonarGet  = async (url, params = {}) => {
  const config = await getActiveConfig();
  return axios.get(`${config.host}${url}`,  { headers: authHeaders(config.token), params, timeout: 30000 });
};

const sonarPost = async (url, data   = {}) => {
  const config = await getActiveConfig();
  return axios.post(`${config.host}${url}`, null, { headers: authHeaders(config.token), params: data, timeout: 30000 });
};

// ── Create Project ────────────────────────────────────────────────────────────
const createProject = async (key, name) => {
  try {
    await sonarPost('/api/projects/create', { project: key, name });
  } catch (err) {
    if (err.response?.status !== 400) throw err; // 400 = already exists
  }
};

// Helper to recursively detect if the project has test directories/files
const detectTests = (dir) => {
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const file of files) {
      const fullPath = path.join(dir, file.name);
      if (file.isDirectory()) {
        if (['node_modules', '.git', 'dist', 'build', 'coverage', 'venv', 'target', 'bin', 'obj'].includes(file.name)) {
          continue;
        }
        if (['test', 'tests'].includes(file.name.toLowerCase())) {
          return true;
        }
        if (detectTests(fullPath)) return true;
      } else {
        const name = file.name.toLowerCase();
        if (name.endsWith('.test.js') || name.endsWith('.spec.js') ||
            name.endsWith('.test.jsx') || name.endsWith('.spec.jsx') ||
            name.endsWith('.test.ts') || name.endsWith('.spec.ts') ||
            name.endsWith('.test.tsx') || name.endsWith('.spec.tsx')) {
          return true;
        }
      }
    }
  } catch {
    // Ignore read errors
  }
  return false;
};

// ── Write sonar-project.properties ───────────────────────────────────────────
const writeProperties = async (clonedPath, projectKey, projectName) => {
  const hasTests = detectTests(clonedPath);
  const config = await getActiveConfig();
  
  const baseExclusions = config.exclusions || [
    '**/node_modules/**',
    '**/bower_components/**',
    '**/dist/**',
    '**/build/**',
    '**/coverage/**',
    '**/.git/**',
    '**/.github/**',
    '**/.vscode/**',
    '**/.idea/**',
    '**/venv/**',
    '**/__pycache__/**',
    '**/target/**',
    '**/bin/**',
    '**/obj/**'
  ];

  const testPatterns = config.testInclusions || [
    '**/*.test.js',
    '**/*.spec.js',
    '**/*.test.jsx',
    '**/*.spec.jsx',
    '**/*.test.ts',
    '**/*.spec.ts',
    '**/*.test.tsx',
    '**/*.spec.tsx'
  ];

  // If there are tests, we exclude them from main source metrics to avoid overlap
  const exclusions = hasTests ? [...baseExclusions, ...testPatterns] : baseExclusions;

  const content = [
    `sonar.projectKey=${projectKey}`,
    `sonar.projectName=${projectName}`,
    `sonar.host.url=${config.host}`,
    `sonar.token=${config.token}`,
    `sonar.sources=.`,
    `sonar.sourceEncoding=UTF-8`,
    `sonar.scm.disabled=true`,
    `sonar.exclusions=${exclusions.join(',')}`,
  ];

  if (hasTests) {
    content.push(`sonar.tests=.`);
    content.push(`sonar.test.inclusions=${[...testPatterns, '**/test/**', '**/tests/**'].join(',')}`);
  }

  fs.writeFileSync(path.join(clonedPath, 'sonar-project.properties'), content.join('\n'), 'utf-8');
  console.log(`📝 Wrote sonar-project.properties (hasTests: ${hasTests})`);
};

// ── Run sonar-scanner CLI ─────────────────────────────────────────────────────
const runScanner = (clonedPath) =>
  new Promise((resolve, reject) => {
    const proc = spawn('sonar-scanner', [], { cwd: clonedPath, stdio: 'pipe' });
    let output = '';
    proc.stdout.on('data', d => { output += d.toString(); process.stdout.write(d); });
    proc.stderr.on('data', d => { output += d.toString(); process.stderr.write(d); });
    proc.on('close', code => {
      if (code === 0) resolve(output);
      else reject(new Error(`sonar-scanner exited with code ${code}\n${output}`));
    });
  });

// ── Poll for analysis completion (Compute Engine Task & Quality Gate) ─────────
const waitForAnalysis = async (projectKey, clonedPath = null) => {
  let ceTaskId = null;

  // Try to extract the ceTaskId from the local .scannerwork/report-task.txt file
  if (clonedPath) {
    try {
      const taskFile = path.join(clonedPath, '.scannerwork', 'report-task.txt');
      if (fs.existsSync(taskFile)) {
        const content = fs.readFileSync(taskFile, 'utf-8');
        const match = content.match(/ceTaskId=(.*)/);
        if (match && match[1]) {
          ceTaskId = match[1].trim();
          console.log(`🎯 Found SonarQube ceTaskId from report-task.txt: ${ceTaskId}`);
        }
      }
    } catch (e) {
      console.warn('Failed to parse ceTaskId from report-task.txt:', e.message);
    }
  }

  // Fallback: search for the latest active or queued task for this component on the server
  if (!ceTaskId) {
    try {
      const { data } = await sonarGet('/api/ce/component', { component: projectKey });
      if (data?.queue && data.queue.length > 0) {
        ceTaskId = data.queue[0].id;
      } else if (data?.currentActiveTask) {
        ceTaskId = data.currentActiveTask.id;
      }
      
      if (!ceTaskId) {
        const { data: actData } = await sonarGet('/api/ce/activity', { component: projectKey });
        if (actData?.tasks && actData.tasks.length > 0) {
          ceTaskId = actData.tasks[0].id;
        }
      }
      if (ceTaskId) {
        console.log(`🎯 Found fallback ceTaskId from component activity: ${ceTaskId}`);
      }
    } catch (e) {
      console.warn('Failed to fetch ceTaskId from api/ce/component:', e.message);
    }
  }

  const maxAttempts = 60;
  if (ceTaskId) {
    // Poll the specific Compute Engine task ID until it is completed
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(r => setTimeout(r, 4000));
      try {
        const { data } = await sonarGet('/api/ce/task', { id: ceTaskId });
        const task = data?.task;
        console.log(`[Sonar CE Task] Status of ${ceTaskId}: ${task?.status} (Attempt ${i + 1}/${maxAttempts})`);
        
        if (task?.status === 'SUCCESS') {
          break; // Task is fully completed and indexed on the server
        } else if (task?.status === 'FAILED' || task?.status === 'CANCELED') {
          throw new Error(`SonarQube Compute Engine task failed with status: ${task.status}`);
        }
      } catch (err) {
        console.warn(`Polling CE task attempt ${i + 1}: ${err.message}`);
      }
    }
  } else {
    // Hard fallback: wait for a general safety buffer
    console.warn('No ceTaskId could be resolved. Proceeding with 15-second safety buffer...');
    await new Promise(r => setTimeout(r, 15000));
  }

  // Retrieve the final Quality Gate project status
  for (let i = 0; i < 5; i++) {
    try {
      const { data } = await sonarGet('/api/qualitygates/project_status', { projectKey });
      if (data?.projectStatus?.status) {
        return data.projectStatus.status;
      }
    } catch (err) {
      console.warn(`Polling final Quality Gate status: ${err.message}`);
    }
    await new Promise(r => setTimeout(r, 2000));
  }

  return 'ERROR';
};

// ── Fetch Metrics ─────────────────────────────────────────────────────────────
const fetchMetrics = async (projectKey) => {
  const metricKeys = 'bugs,vulnerabilities,code_smells,coverage,duplicated_lines_density,ncloc,complexity';
  const { data }   = await sonarGet('/api/measures/component', { component: projectKey, metricKeys });
  const measures   = data.component?.measures || [];
  const get        = (key) => parseFloat(measures.find(m => m.metric === key)?.value || '0');
  return {
    bugs:            get('bugs'),
    vulnerabilities: get('vulnerabilities'),
    codeSmells:      get('code_smells'),
    coverage:        get('coverage'),
    duplications:    get('duplicated_lines_density'),
    ncloc:           get('ncloc'),
    complexity:      get('complexity'),
  };
};

// ── Fetch Rule Details (name + description) ───────────────────────────────────
const ruleCache = {};
const fetchRuleDetail = async (ruleKey) => {
  if (ruleCache[ruleKey]) return ruleCache[ruleKey];
  try {
    const { data } = await sonarGet('/api/rules/show', { key: ruleKey });
    const rule = data.rule || {};
    const detail = {
      name:     rule.name   || ruleKey,
      htmlDesc: rule.htmlDesc || rule.mdDesc || '',
    };
    ruleCache[ruleKey] = detail;
    return detail;
  } catch {
    return { name: ruleKey, htmlDesc: '' };
  }
};

// ── Fetch Source Code Snippet Around an Issue ─────────────────────────────────
const fetchCodeSnippet = async (componentKey, startLine, endLine) => {
  if (!componentKey || !startLine) return '';
  try {
    const from = Math.max(1, startLine - 3);
    const to   = (endLine || startLine) + 3;
    const { data } = await sonarGet('/api/sources/show', { key: componentKey, from, to });
    return (data.sources || [])
      .map(([lineNum, content]) => `${String(lineNum).padStart(4, ' ')} | ${content}`)
      .join('\n');
  } catch {
    return '';
  }
};

// ── Fetch All Issues with Full Detail ────────────────────────────────────────
const fetchIssues = async (projectKey) => {
  // Fetch all open issues (paginated if needed)
  let allIssues = [];
  let page = 1;
  while (true) {
    const { data } = await sonarGet('/api/issues/search', {
      componentKeys: projectKey,
      ps:            100,
      p:             page,
      resolved:      'false',
      additionalFields: 'rules,comments',
    });
    allIssues = allIssues.concat(data.issues || []);
    if (allIssues.length >= (data.total || 0) || (data.issues || []).length === 0) break;
    page++;
  }

  console.log(`📊 Fetching details for ${allIssues.length} issues...`);

  // Enrich each issue
  const enriched = [];
  for (const i of allIssues) {
    const tr          = i.textRange || {};
    const componentKey = i.component; // Full key e.g. "project:src/app.js"
    const filePath    = componentKey?.split(':').slice(1).join(':') || componentKey || '';
    const startLine   = i.line || tr.startLine || 0;
    const endLine     = tr.endLine   || startLine;

    // Parallel fetch: rule details + code snippet
    const [ruleDetail, codeSnippet] = await Promise.all([
      fetchRuleDetail(i.rule),
      fetchCodeSnippet(componentKey, startLine, endLine),
    ]);

    enriched.push({
      rule:        i.rule,
      ruleName:    ruleDetail.name,
      ruleDesc:    ruleDetail.htmlDesc,
      severity:    i.severity,
      type:        i.type,
      component:   filePath,
      fullKey:     componentKey,
      line:        startLine,
      endLine,
      startOffset: tr.startOffset || 0,
      endOffset:   tr.endOffset   || 0,
      message:     i.message,
      effort:      i.effort || i.debt || '',
      tags:        i.tags   || [],
      status:      i.status || 'OPEN',
      codeSnippet,
    });
  }

  return enriched;
};

module.exports = { createProject, writeProperties, runScanner, waitForAnalysis, fetchMetrics, fetchIssues };
