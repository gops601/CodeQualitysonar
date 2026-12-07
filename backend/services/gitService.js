const simpleGit = require('simple-git');
const path = require('path');
const fs   = require('fs');
const { v4: uuidv4 } = require('uuid');

const CLONE_BASE = process.env.CLONE_BASE || '/tmp/codeq_repos';

/**
 * Clone a repository into a unique temp folder.
 * Returns the local path of the cloned repo.
 */
const cloneRepo = async (repoUrl) => {
  const cloneDir = path.join(CLONE_BASE, uuidv4());
  fs.mkdirSync(cloneDir, { recursive: true });

  const git = simpleGit();
  await git.clone(repoUrl, cloneDir, ['--depth', '1']);
  return cloneDir;
};

/**
 * Remove the cloned repo directory.
 */
const cleanup = (cloneDir) => {
  try {
    fs.rmSync(cloneDir, { recursive: true, force: true });
    console.log(`🧹 Cleaned up repository: ${cloneDir}`);
  } catch (e) {
    console.warn('Cleanup warning:', e.message);
  }

};

module.exports = { cloneRepo, cleanup };
