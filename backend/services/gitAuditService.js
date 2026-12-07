const axios = require('axios');
const { exec } = require('child_process');

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Execute a local shell command and return its output
 */
const runCommand = (cmd, cwd) => {
  return new Promise((resolve, reject) => {
    exec(cmd, { cwd, maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        return reject(new Error(stderr || error.message));
      }
      resolve(stdout.trim());
    });
  });
};

/**
 * Helper to get GitHub authorization header
 */
const getAuthHeaders = (studentToken) => {
  const token = studentToken || process.env.SYSTEM_GITHUB_TOKEN;
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'CodeQuality-Malpractice-Scanner'
  };
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }
  return headers;
};

/**
 * Phase 1: Fetch metadata from the GitHub REST API (Pre-Clone)
 */
const fetchGitHubMetadata = async (owner, repo, token) => {
  try {
    const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}`, {
      headers: getAuthHeaders(token),
      timeout: 10000
    });
    return response.data;
  } catch (err) {
    console.warn(`[Pre-Clone Audit] Failed to fetch repository metadata from GitHub API: ${err.message}`);
    return null;
  }
};

/**
 * Phase 1: Fetch collaborator info from GitHub API (Pre-Clone / Private Repo)
 */
const fetchGitHubCollaborators = async (owner, repo, token) => {
  try {
    const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/collaborators`, {
      headers: getAuthHeaders(token),
      timeout: 10000
    });
    return response.data.map(c => ({
      username: c.login,
      permissions: c.permissions
    }));
  } catch (err) {
    // Highly expected to fail on public repos or when token has restricted permissions (returns 403 or 404)
    console.log(`[Pre-Clone Audit] Collaborator query restricted or unavailable for ${owner}/${repo}: ${err.status || err.message}`);
    return [];
  }
};

/**
 * Phase 1: Fetch recent commits from GitHub API (Pre-Clone)
 */
const fetchGitHubCommits = async (owner, repo, token) => {
  try {
    const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/commits`, {
      headers: getAuthHeaders(token),
      params: { per_page: 50 },
      timeout: 10000
    });
    return response.data.map(c => ({
      sha: c.sha,
      authorName: c.commit?.author?.name || '',
      authorEmail: c.commit?.author?.email || '',
      date: c.commit?.author?.date ? new Date(c.commit.author.date) : null,
      message: c.commit?.message || ''
    }));
  } catch (err) {
    console.warn(`[Pre-Clone Audit] Failed to fetch commits from GitHub API: ${err.message}`);
    return [];
  }
};

/**
 * Phase 2: Run local git-log parsing on the cloned repository (Post-Clone)
 * This acts as a reliable fallback or supplementary source of information.
 */
const runLocalGitAudit = async (cloneDir, studentEmail, studentName) => {
  const localData = {
    commits: [],
    contributors: []
  };

  try {
    // Run git log to get the last 50 commits
    // Format: SHA|AuthorName|AuthorEmail|CommitDate|Subject
    const logOutput = await runCommand(
      'git log -n 50 --pretty=format:"%H|%an|%ae|%ad|%s"',
      cloneDir
    );

    if (logOutput) {
      localData.commits = logOutput.split('\n').map(line => {
        const [sha, authorName, authorEmail, dateStr, message] = line.split('|');
        return {
          sha,
          authorName: authorName || '',
          authorEmail: authorEmail || '',
          date: dateStr ? new Date(dateStr) : null,
          message: message || ''
        };
      });
    }

    // Run shortlog to get count of commits per author
    const shortlogOutput = await runCommand('git shortlog -sn --all', cloneDir);
    if (shortlogOutput) {
      localData.contributors = shortlogOutput.split('\n').map(line => {
        const match = line.trim().match(/^(\d+)\s+(.+)$/);
        if (match) {
          return {
            commitsCount: parseInt(match[1], 10),
            name: match[2].trim()
          };
        }
        return null;
      }).filter(Boolean);
    }
  } catch (err) {
    console.warn(`[Post-Clone Audit] Local git command failed: ${err.message}`);
  }

  return localData;
};

/**
 * Evaluate the metadata to determine the audit status and warnings
 */
const evaluateMalpractice = (localGitData, githubData, studentEmail, studentName) => {
  const emailLower = studentEmail.toLowerCase();
  const nameLower = studentName.toLowerCase();

  // Combine commits from GitHub API and local Git logs to ensure complete audit data
  const commits = localGitData.commits.length > 0 ? localGitData.commits : (githubData.commits || []);
  const totalCommits = commits.length;

  let matchedCommitsCount = 0;
  let emailMatched = false;
  let nameMatched = false;
  const uniqueEmails = new Set();

  commits.forEach(c => {
    const authorEmail = c.authorEmail.toLowerCase();
    const authorName = c.authorName.toLowerCase();

    if (authorEmail) uniqueEmails.add(authorEmail);

    const emailIsMatch = authorEmail === emailLower;
    // Check if name matches (fuzzy containment)
    const nameIsMatch = authorName.includes(nameLower) || nameLower.includes(authorName);

    if (emailIsMatch) emailMatched = true;
    if (nameIsMatch) nameMatched = true;

    if (emailIsMatch || nameIsMatch) {
      matchedCommitsCount++;
    }
  });

  const externalContributorsCount = Math.max(0, uniqueEmails.size - (emailMatched ? 1 : 0));
  const studentCommitRatio = totalCommits > 0 ? (matchedCommitsCount / totalCommits) : 0;

  // Fork Check
  const isFork = githubData.repoMetadata ? !!githubData.repoMetadata.fork : false;
  const parentRepoUrl = isFork && githubData.repoMetadata.parent ? githubData.repoMetadata.parent.html_url : '';

  // Age Check
  let repoAgeDays = 0;
  if (githubData.repoMetadata?.created_at) {
    const createdDate = new Date(githubData.repoMetadata.created_at);
    repoAgeDays = Math.max(0, Math.floor((Date.now() - createdDate) / (1000 * 60 * 60 * 24)));
  }

  // Thresholds
  const minRatio = parseFloat(process.env.MIN_STUDENT_COMMIT_RATIO) || 0.50;

  // Determine Overall Status
  let status = 'PASS';
  if (isFork || externalContributorsCount > 1 || studentCommitRatio < minRatio || (!emailMatched && !nameMatched)) {
    status = 'WARNING';
  }

  // Severe malpractice (e.g. absolutely zero matches, or 100% outsourcing)
  if (totalCommits > 0 && matchedCommitsCount === 0) {
    status = 'FAIL';
  }

  return {
    studentEmailMatched: emailMatched,
    studentNameMatched: nameMatched,
    externalContributorsCount,
    isForkWarning: isFork,
    commitFrequencyFlag: false, // Can be extended if timestamp frequency analysis is required
    repoAgeDays,
    studentCommitRatio,
    status,
    parentRepoUrl
  };
};

/**
 * Main entrypoint for run-time auditing
 */
const performAudit = async (params) => {
  const { gitAccount, projectName, repoType, gitPassword, studentEmail, studentName, cloneDir } = params;

  const isGitHub = repoType === 'public' || repoType === 'private';
  const token = repoType === 'private' ? gitPassword : null;

  const githubData = {
    repoMetadata: null,
    collaborators: [],
    commits: []
  };

  // 1. Fetch GitHub API checks if it is a GitHub repository
  if (isGitHub && process.env.ENABLE_MALPRACTICE_AUDIT !== 'false') {
    githubData.repoMetadata = await fetchGitHubMetadata(gitAccount, projectName, token);
    githubData.collaborators = await fetchGitHubCollaborators(gitAccount, projectName, token);
    githubData.commits = await fetchGitHubCommits(gitAccount, projectName, token);
  }

  // 2. Fetch Local Git logs (only if cloneDir is provided)
  let localGitData = { commits: [], contributors: [] };
  if (cloneDir) {
    localGitData = await runLocalGitAudit(cloneDir, studentEmail, studentName);
  }

  // 3. Evaluate malpractice and ownership matching
  const auditSummary = evaluateMalpractice(localGitData, githubData, studentEmail, studentName);

  return {
    ownerName: githubData.repoMetadata?.owner?.login || gitAccount,
    projectName: githubData.repoMetadata?.name || projectName,
    repoName: githubData.repoMetadata?.name || projectName,
    createdAt: githubData.repoMetadata?.created_at ? new Date(githubData.repoMetadata.created_at) : (localGitData.commits.length > 0 ? localGitData.commits[localGitData.commits.length - 1].date : new Date()),
    updatedAt: githubData.repoMetadata?.updated_at ? new Date(githubData.repoMetadata.updated_at) : (localGitData.commits.length > 0 ? localGitData.commits[0].date : new Date()),
    isFork: githubData.repoMetadata ? !!githubData.repoMetadata.fork : false,
    parentRepoUrl: auditSummary.parentRepoUrl,
    collaborators: githubData.collaborators,
    commitsCount: githubData.repoMetadata?.size || localGitData.commits.length, // sizing or commit length
    commits: localGitData.commits.length > 0 ? localGitData.commits : githubData.commits,
    auditSummary
  };
};

/**
 * Fetch pull requests for GitHub repository
 */
const fetchGitHubPulls = async (owner, repo, token) => {
  try {
    const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/pulls`, {
      headers: getAuthHeaders(token),
      params: { state: 'all', per_page: 50 },
      timeout: 10000
    });
    return response.data.map(p => ({
      number: p.number,
      title: p.title,
      state: p.state,
      user: p.user?.login || 'unknown',
      createdAt: p.created_at,
      closedAt: p.closed_at,
      mergedAt: p.merged_at
    }));
  } catch (err) {
    console.warn(`[Live Audit] Failed to fetch pulls from GitHub API: ${err.message}`);
    return [];
  }
};

/**
 * Fetch push events for GitHub repository
 */
const fetchGitHubPushes = async (owner, repo, token) => {
  try {
    const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/events`, {
      headers: getAuthHeaders(token),
      params: { per_page: 100 },
      timeout: 10000
    });
    return response.data
      .filter(e => e.type === 'PushEvent')
      .map(e => ({
        id: e.id,
        pusher: e.actor?.login || 'unknown',
        ref: e.payload?.ref || '',
        commitsCount: e.payload?.commits?.length || 0,
        commits: (e.payload?.commits || []).map(c => ({
          sha: c.sha,
          message: c.message,
          authorEmail: c.author?.email || ''
        })),
        createdAt: e.created_at
      }));
  } catch (err) {
    console.warn(`[Live Audit] Failed to fetch pushes/events from GitHub API: ${err.message}`);
    return [];
  }
};

/**
 * Bitbucket request headers helper
 */
const getBitbucketHeaders = (username, password) => {
  const headers = {
    'Accept': 'application/json',
    'User-Agent': 'CodeQuality-Malpractice-Scanner'
  };
  if (username && password) {
    headers['Authorization'] = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
  }
  return headers;
};

/**
 * Fetch commits for Bitbucket repository
 */
const fetchBitbucketCommits = async (workspace, repo, username, password) => {
  try {
    const response = await axios.get(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repo}/commits`, {
      headers: getBitbucketHeaders(username, password),
      timeout: 10000
    });
    return (response.data?.values || []).map(c => ({
      sha: c.hash,
      authorName: c.author?.raw || '',
      authorEmail: c.author?.raw?.match(/<([^>]+)>/)?.[1] || '',
      date: c.date ? new Date(c.date) : null,
      message: c.message || ''
    }));
  } catch (err) {
    console.warn(`[Bitbucket Live] Failed to fetch commits: ${err.message}`);
    return [];
  }
};

/**
 * Fetch pull requests for Bitbucket repository
 */
const fetchBitbucketPulls = async (workspace, repo, username, password) => {
  try {
    const response = await axios.get(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repo}/pullrequests`, {
      headers: getBitbucketHeaders(username, password),
      timeout: 10000
    });
    return (response.data?.values || []).map(p => ({
      number: p.id,
      title: p.title,
      state: p.state,
      user: p.author?.username || p.author?.display_name || 'unknown',
      createdAt: p.created_on,
      closedAt: p.closed_on,
      mergedAt: p.merged_on
    }));
  } catch (err) {
    console.warn(`[Bitbucket Live] Failed to fetch PRs: ${err.message}`);
    return [];
  }
};

/**
 * Fetch activity/pushes for Bitbucket repository
 */
const fetchBitbucketActivity = async (workspace, repo, username, password) => {
  try {
    const response = await axios.get(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repo}/activity`, {
      headers: getBitbucketHeaders(username, password),
      timeout: 10000
    });
    return (response.data?.values || [])
      .filter(a => a.update || a.pull_request)
      .map(a => {
        if (a.update) {
          return {
            id: a.update.date,
            pusher: a.update.author?.username || a.update.author?.display_name || 'unknown',
            ref: a.update.destination?.name || '',
            commitsCount: a.update.commits?.length || 1,
            createdAt: a.update.date,
            type: 'push'
          };
        } else {
          return {
            id: a.pull_request.id,
            pusher: a.pull_request.author?.username || 'unknown',
            title: a.pull_request.title,
            createdAt: a.pull_request.created_on,
            type: 'pull_request'
          };
        }
      });
  } catch (err) {
    console.warn(`[Bitbucket Live] Failed to fetch activity: ${err.message}`);
    return [];
  }
};

/**
 * Main live git data aggregator
 */
const fetchLiveGitData = async (params) => {
  const { gitAccount, projectName, repoType, gitUsername, gitPassword } = params;
  const isGitHub = repoType === 'public' || repoType === 'private';
  const isBitbucket = repoType === 'bitbucket_public' || repoType === 'bitbucket_private';
  
  if (isGitHub) {
    const token = repoType === 'private' ? gitPassword : null;
    const [commits, pulls, pushes] = await Promise.all([
      fetchGitHubCommits(gitAccount, projectName, token),
      fetchGitHubPulls(gitAccount, projectName, token),
      fetchGitHubPushes(gitAccount, projectName, token)
    ]);
    return { provider: 'github', commits, pulls, pushes };
  } else if (isBitbucket) {
    const token = repoType === 'bitbucket_private' ? gitPassword : null;
    const username = repoType === 'bitbucket_private' ? gitUsername : null;
    
    const [commits, pulls, pushes] = await Promise.all([
      fetchBitbucketCommits(gitAccount, projectName, username, token),
      fetchBitbucketPulls(gitAccount, projectName, username, token),
      fetchBitbucketActivity(gitAccount, projectName, username, token)
    ]);
    return { provider: 'bitbucket', commits, pulls, pushes };
  }
  return { provider: 'unknown', commits: [], pulls: [], pushes: [] };
};

module.exports = { performAudit, fetchLiveGitData };
