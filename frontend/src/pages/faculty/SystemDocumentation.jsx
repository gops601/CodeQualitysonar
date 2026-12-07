import { useState } from 'react';
import Sidebar from '../../components/Sidebar';

const SVGIcons = {
  Overview: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  ),
  Doc: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  ),
  Architecture: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A8.982 8.982 0 0 1 12 21c-2.485 0-4.5-4.03-4.5-9" />
    </svg>
  ),
  Database: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0v3.75" />
    </svg>
  ),
  API: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
    </svg>
  ),
  Frontend: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
    </svg>
  ),
  Config: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  )
};

export default function SystemDocumentation() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('overview');

  const handlePrint = () => {
    // Open all details elements temporarily for clean printing
    const details = document.querySelectorAll('details');
    const previouslyClosed = [];
    details.forEach(d => {
      if (!d.hasAttribute('open')) {
        previouslyClosed.push(d);
        d.setAttribute('open', 'true');
      }
    });

    setTimeout(() => {
      window.print();
      // Restore state after print dialog closes
      previouslyClosed.forEach(d => d.removeAttribute('open'));
    }, 150);
  };

  // Documentation Database Index
  const docSections = [
    {
      id: 'overview',
      category: 'System Overview',
      title: '🎯 Application Overview & Purpose',
      keywords: 'about system introduction role student faculty admin codequality analyzer sonarqube',
      content: (
        <div>
          <h2>Application Overview & Purpose</h2>
          <p>
            The <strong>CodeQuality Analyzer</strong> is an industrial-grade academic assessment framework designed to automate the
            evaluation of software projects. It integrates static analysis scanner pipelines (powered by SonarQube) and repository auditing 
            (supporting public GitHub, private git servers, and a built-in Gitea instance) to assess code cleanliness, identify 
            security bugs, check coverage, and run malpractice detection protocols (such as fork evaluation and authorship analysis).
          </p>
          <div className="alert alert-info">
            <strong>Key Target Users:</strong>
            <ul>
              <li><strong>Students:</strong> Can submit project repo links, track scan stages via real-time loaders, view quality gate details (bugs, coverage, smells), and download full analysis PDFs.</li>
              <li><strong>Faculty:</strong> Can oversee student directories, view global reports, audit commit histories, download metrics spreadsheets, and analyze code issues.</li>
              <li><strong>Administrators:</strong> Can provision faculty accounts, manage system-wide variables, trace SSO callback handshakes, and configure LMS API connections.</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'architecture',
      category: 'Architecture',
      title: '🏗️ Platform Architecture & Containers',
      keywords: 'docker compose container gitea postgres mongo nginx proxy sonarqube flow network backend frontend',
      content: (
        <div>
          <h2>Platform Architecture & Containers</h2>
          <p>
            The system is built as a microservices architecture hosted inside Docker containers. Communication is secured via internal network bridges and an Nginx reverse proxy.
          </p>
          
          <div className="arch-map">
            <div className="arch-node proxy">🌐 HTTPS Proxy (Port 8443)</div>
            <div className="arch-connector">↓</div>
            <div className="arch-row">
              <div className="arch-node frontend">💻 React Frontend (Port 3010)</div>
              <div className="arch-node backend">⚙️ Express Backend (Port 5005)</div>
            </div>
            <div className="arch-connector">↓</div>
            <div className="arch-services-grid">
              <div className="arch-node service">📊 SonarQube Core (Port 9000)</div>
              <div className="arch-node service">📦 Gitea Git (Port 3080)</div>
              <div className="arch-node service">🗄️ MongoDB Database</div>
              <div className="arch-node service">🗄️ PostgreSQL DB</div>
            </div>
          </div>

          <table className="docs-table" style={{ marginTop: '1.5rem' }}>
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Container ID</th>
                <th>Role</th>
                <th>Port Mapping</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>React Frontend</strong></td>
                <td><code>codeq_frontend</code></td>
                <td>Vite-powered SPA served via Nginx. Single-page client router.</td>
                <td><code>3010 to 3000</code></td>
              </tr>
              <tr>
                <td><strong>Express API Server</strong></td>
                <td><code>codeq_backend</code></td>
                <td>Handles logic, spawns Sonar Scanners, clones repositories, queries Git APIs, issues JWTs.</td>
                <td><code>5005 to 5000</code></td>
              </tr>
              <tr>
                <td><strong>SonarQube Community</strong></td>
                <td><code>codeq_sonarqube</code></td>
                <td>Static analysis engine evaluating code style, bugs, complexity, and smells.</td>
                <td>Internal</td>
              </tr>
              <tr>
                <td><strong>Gitea Server</strong></td>
                <td><code>codeq_gitea</code></td>
                <td>Local git provider for internal submissions. Registered tokens are parsed by backend.</td>
                <td><code>3080 to 3000</code></td>
              </tr>
              <tr>
                <td><strong>MongoDB Data Store</strong></td>
                <td><code>codeq_mongo</code></td>
                <td>Primary document database for storing user details, reports, issues list, and configs.</td>
                <td><code>27017 to 27017</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    },
    {
      id: 'db-schema',
      category: 'Database Schema',
      title: '🗄️ Database Schemas & Models',
      keywords: 'database mongodb model mongoose schema fields user schema report schema lmsconfig schema user report lmsconfig',
      content: (
        <div>
          <h2>Database Schemas & Models (Mongoose Spec)</h2>
          <p>
            Primary database entities are managed via Mongoose schemas mapped to MongoDB collections. Below is the detailed schema specifications including nested sub-documents, indexes, validation constraints, and model hooks.
          </p>

          <h3 className="section-sub-title">1. User Schema (<code>users</code> Collection)</h3>
          <p className="schema-desc">Manages user registration, profiles, batch boundaries, block statuses, and passwords.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Field Path</th>
                <th>Mongoose Type</th>
                <th>Validation / Options</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>_id</code></td>
                <td>ObjectId</td>
                <td>Auto-generated index</td>
                <td>Unique system identifier for the account.</td>
              </tr>
              <tr>
                <td><code>role</code></td>
                <td>String</td>
                <td><code>required: true</code>, <code>enum: ['student', 'faculty', 'admin']</code></td>
                <td>User account access permissions level.</td>
              </tr>
              <tr>
                <td><code>name</code></td>
                <td>String</td>
                <td><code>required: true</code>, <code>trim: true</code></td>
                <td>Display name of the user.</td>
              </tr>
              <tr>
                <td><code>email</code></td>
                <td>String</td>
                <td><code>required: true</code>, <code>unique: true</code>, <code>lowercase: true</code>, <code>trim: true</code></td>
                <td>Unique login identifier. Matches against Git commit authors for validation.</td>
              </tr>
              <tr>
                <td><code>password</code></td>
                <td>String</td>
                <td><code>required: true</code>, <code>select: false</code> (hidden in queries)</td>
                <td>Salted and hashed credentials via bcrypt (12 rounds).</td>
              </tr>
              <tr>
                <td><code>studentId</code></td>
                <td>String</td>
                <td><code>sparse: true</code> (Students only)</td>
                <td>Unique identifier code (e.g. S2024001). Checked against commit registers.</td>
              </tr>
              <tr>
                <td><code>batchNo</code></td>
                <td>String</td>
                <td><code>trim: true</code> (Students only)</td>
                <td>The assigned cohort batch name (e.g. Batch 1).</td>
              </tr>
              <tr>
                <td><code>domain</code></td>
                <td>String</td>
                <td><code>trim: true</code> (Students only)</td>
                <td>Specialization/Domain area (e.g. AI & ML).</td>
              </tr>
              <tr>
                <td><code>assignedBatches</code></td>
                <td>Array (String)</td>
                <td><code>default: []</code> (Faculty only)</td>
                <td>Boundaries defining which student batches the faculty coordinator can oversee.</td>
              </tr>
              <tr>
                <td><code>isBlocked</code></td>
                <td>Boolean</td>
                <td><code>default: false</code></td>
                <td>If true, immediately halts user sessions and prevents login handshakes.</td>
              </tr>
              <tr>
                <td><code>createdAt</code> / <code>updatedAt</code></td>
                <td>Date</td>
                <td>Mongoose timestamps option</td>
                <td>Date trackers.</td>
              </tr>
            </tbody>
          </table>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>2. Report Schema (<code>reports</code> Collection)</h3>
          <p className="schema-desc">Stores repository submission details, real-time pipeline status, SonarQube static analysis metrics, issues list, and Git metadata audits.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Field Path</th>
                <th>Mongoose Type</th>
                <th>Validation / Options</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>student</code></td>
                <td>ObjectId</td>
                <td><code>ref: 'User'</code></td>
                <td>Reference link to the submitting student account record.</td>
              </tr>
              <tr>
                <td><code>studentId</code></td>
                <td>String</td>
                <td><code>required: true</code></td>
                <td>Student ID copy captured during project submission.</td>
              </tr>
              <tr>
                <td><code>name</code> / <code>email</code></td>
                <td>String</td>
                <td><code>required: true</code></td>
                <td>Submitting user info used during email/name check verification.</td>
              </tr>
              <tr>
                <td><code>batchNo</code> / <code>domain</code></td>
                <td>String</td>
                <td>Optional metadata</td>
                <td>Batch and domain markers inherited from student profile.</td>
              </tr>
              <tr>
                <td><code>projectName</code></td>
                <td>String</td>
                <td><code>required: true</code></td>
                <td>Display name of the project.</td>
              </tr>
              <tr>
                <td><code>repoType</code></td>
                <td>String</td>
                <td><code>required: true</code>, <code>enum: ['public','private','local','bitbucket_public','bitbucket_private']</code></td>
                <td>Remote git server category type. Determines cloning credentials workflow.</td>
              </tr>
              <tr>
                <td><code>repoUrl</code></td>
                <td>String</td>
                <td>Optional URL string</td>
                <td>Full clone address URL.</td>
              </tr>
              <tr>
                <td><code>gitUsername</code> / <code>gitPassword</code></td>
                <td>String</td>
                <td>Credentials fields</td>
                <td>Username and token/app password credentials for private repository clones.</td>
              </tr>
              <tr>
                <td><code>status</code></td>
                <td>String</td>
                <td><code>enum: ['pending','cloning','scanning','scanned','pdf_ready','done','failed']</code></td>
                <td>Active processing state of the analysis pipeline.</td>
              </tr>
              <tr>
                <td><code>progress</code></td>
                <td>Sub-document</td>
                <td>Nested progress detail schema</td>
                <td>Tracks scanner progress percentage step updates (stage, current, total, message).</td>
              </tr>
              <tr>
                <td><code>errorMessage</code></td>
                <td>String</td>
                <td>Failed logs stack</td>
                <td>Error messages logged if clone or static analysis step fails.</td>
              </tr>
              <tr>
                <td><code>rawReportPath</code> / <code>pdfPath</code></td>
                <td>String</td>
                <td>Server files links</td>
                <td>File storage directories for raw json and generated PDFs.</td>
              </tr>
              <tr>
                <td><code>completedAt</code></td>
                <td>Date</td>
                <td>Date stamp</td>
                <td>Time stamp documenting when scanner analysis completed.</td>
              </tr>

              {/* SONAR METRICS */}
              <tr style={{ background: 'var(--bg-elevated)' }}>
                <td colSpan="4" style={{ fontWeight: 'bold', fontSize: '0.8rem', paddingLeft: '1rem' }}>── SonarQube Metrics Sub-document (<code>sonarMetrics</code>) ──</td>
              </tr>
              <tr>
                <td><code>sonarMetrics.qualityGate</code></td>
                <td>String</td>
                <td><code>default: 'NONE'</code> (OK / ERROR / NONE)</td>
                <td>Indicates whether the project meets configured gate parameters.</td>
              </tr>
              <tr>
                <td><code>sonarMetrics.bugs</code> / <code>vulnerabilities</code></td>
                <td>Number</td>
                <td>Defects counts</td>
                <td>Counts of total static analysis bugs and security violations.</td>
              </tr>
              <tr>
                <td><code>sonarMetrics.codeSmells</code> / <code>duplications</code></td>
                <td>Number</td>
                <td>Code smell/duplication rates</td>
                <td>Maintainability rating smells count and duplicated lines density percentage.</td>
              </tr>
              <tr>
                <td><code>sonarMetrics.coverage</code></td>
                <td>Number</td>
                <td>Test coverage rate</td>
                <td>Calculated unit test coverage percentage.</td>
              </tr>
              <tr>
                <td><code>sonarMetrics.ncloc</code> / <code>complexity</code></td>
                <td>Number</td>
                <td>Complexity parameters</td>
                <td>Number of Lines of Code (ncloc) and cyclomatic code path complexity.</td>
              </tr>

              {/* ISSUES ARRAY */}
              <tr style={{ background: 'var(--bg-elevated)' }}>
                <td colSpan="4" style={{ fontWeight: 'bold', fontSize: '0.8rem', paddingLeft: '1rem' }}>── Detailed Issues Array (<code>issues</code>) ──</td>
              </tr>
              <tr>
                <td><code>issues[].rule</code> / <code>ruleName</code></td>
                <td>String</td>
                <td>SonarQube keys</td>
                <td>Rule identifier codes and human-readable titles.</td>
              </tr>
              <tr>
                <td><code>issues[].severity</code> / <code>type</code></td>
                <td>String</td>
                <td>Severity/Type Enums</td>
                <td>Severity (BLOCKER, CRITICAL, etc.) and type (BUG, VULNERABILITY, CODE_SMELL).</td>
              </tr>
              <tr>
                <td><code>issues[].component</code> / <code>line</code></td>
                <td>String / Number</td>
                <td>Violating code location</td>
                <td>Relative path to the violating file and line number.</td>
              </tr>
              <tr>
                <td><code>issues[].message</code> / <code>effort</code></td>
                <td>String</td>
                <td>Defect details</td>
                <td>Explanatory issue details text and time/effort estimates to remediate (e.g. 5min).</td>
              </tr>
              <tr>
                <td><code>issues[].codeSnippet</code></td>
                <td>String</td>
                <td>Source preview</td>
                <td>Surrounding source code block snippet context. Used for UI code browser views.</td>
              </tr>

              {/* GIT METADATA AUDITING */}
              <tr style={{ background: 'var(--bg-elevated)' }}>
                <td colSpan="4" style={{ fontWeight: 'bold', fontSize: '0.8rem', paddingLeft: '1rem' }}>── Git Integrity Auditing Sub-document (<code>gitMetadata</code>) ──</td>
              </tr>
              <tr>
                <td><code>gitMetadata.isFork</code></td>
                <td>Boolean</td>
                <td>Pre-clone checked</td>
                <td>If true, repository is a clone or fork of another source. Triggers WARNING.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.parentRepoUrl</code></td>
                <td>String</td>
                <td>Fork parent URL</td>
                <td>Link URL of the template or base repository cloned/forked from.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.commitsCount</code></td>
                <td>Number</td>
                <td>Commit count totals</td>
                <td>Sum total of commits found in the local repository logs.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.commits[].authorEmail</code></td>
                <td>String</td>
                <td>Commit log registry</td>
                <td>Email headers parsed from git log. Used to match student database emails.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.auditSummary.studentCommitRatio</code></td>
                <td>Number</td>
                <td>Commit contribution percentage</td>
                <td>Student's commits / total commits. Must exceed <code>MIN_STUDENT_COMMIT_RATIO</code>.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.auditSummary.externalContributorsCount</code></td>
                <td>Number</td>
                <td>Foreign contributors</td>
                <td>Number of unauthorized external developers writing commits.</td>
              </tr>
              <tr>
                <td><code>gitMetadata.auditSummary.status</code></td>
                <td>String</td>
                <td><code>enum: ['PASS', 'WARNING', 'FAIL']</code></td>
                <td>Overall git auditing integrity status results badge.</td>
              </tr>
            </tbody>
          </table>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>3. LMS Integration Config Schema (<code>lmsconfigs</code> Collection)</h3>
          <p className="schema-desc">Stores configuration parameters, app trust validation tokens, synchronization logs, and metrics sync details.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Field Path</th>
                <th>Mongoose Type</th>
                <th>Validation / Options</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>protocol</code></td>
                <td>String</td>
                <td><code>enum: ['oauth2', 'saml2']</code>, default <code>'oauth2'</code></td>
                <td>Authentication method category protocol in use.</td>
              </tr>
              <tr>
                <td><code>lmsName</code></td>
                <td>String</td>
                <td>Provider label string</td>
                <td>Name of the target LMS provider (e.g. ICTAK Moodle LMS).</td>
              </tr>
              <tr>
                <td><code>issuerUrl</code></td>
                <td>String</td>
                <td>Metadata Endpoint Base URL</td>
                <td>Base address host of the Identity Provider.</td>
              </tr>
              <tr>
                <td><code>clientId</code> / <code>clientSecret</code></td>
                <td>String</td>
                <td>OAuth keys</td>
                <td>Client identifier parameters mapping to Moodle OIDC configs.</td>
              </tr>
              <tr>
                <td><code>appTrustToken</code></td>
                <td>String</td>
                <td><code>required: true</code></td>
                <td>Cryptographic token used to authenticate widget dashboard queries from the external LMS.</td>
              </tr>
              <tr>
                <td><code>isEnabled</code></td>
                <td>Boolean</td>
                <td><code>default: true</code></td>
                <td>SSO module status master switch.</td>
              </tr>
              <tr>
                <td><code>totalLogins</code> / <code>studentLogins</code></td>
                <td>Number</td>
                <td>Analytics counters</td>
                <td>Synchronization counters monitoring successful logins count.</td>
              </tr>
              <tr>
                <td><code>logs</code></td>
                <td>Array (Sub-document)</td>
                <td>Audit logs details</td>
                <td>List of the last SSO sync records (username, email, role, IP, success/failure).</td>
              </tr>
            </tbody>
          </table>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>4. SonarQube Config Schema (<code>sonarconfigs</code> Collection)</h3>
          <p className="schema-desc">Persists custom SonarQube container endpoint connections, file scanning exclusions list, and administrator quality gate boundaries.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Field Path</th>
                <th>Mongoose Type</th>
                <th>Validation / Options</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>sonarHost</code></td>
                <td>String</td>
                <td>Optional connection URL</td>
                <td>The custom base URL of the active SonarQube container instance (falls back to <code>.env</code> value).</td>
              </tr>
              <tr>
                <td><code>sonarToken</code></td>
                <td>String</td>
                <td>Optional token key</td>
                <td>Secure authentication token used by scanner and API calls (falls back to <code>.env</code> value).</td>
              </tr>
              <tr>
                <td><code>globalExclusions</code></td>
                <td>Array (String)</td>
                <td><code>default: []</code></td>
                <td>List of file/folder glob pattern paths ignored during analysis.</td>
              </tr>
              <tr>
                <td><code>testInclusions</code></td>
                <td>Array (String)</td>
                <td><code>default: []</code></td>
                <td>List of file glob patterns classified as test suites.</td>
              </tr>
              <tr>
                <td><code>qualityGateEnabled</code></td>
                <td>Boolean</td>
                <td><code>default: false</code></td>
                <td>If true, overloads standard SonarQube gates with local custom rule thresholds.</td>
              </tr>
              <tr>
                <td><code>minCoverage</code></td>
                <td>Number</td>
                <td><code>default: 0</code> (0 - 100)</td>
                <td>Minimum percentage of code coverage required to pass.</td>
              </tr>
              <tr>
                <td><code>maxBugs</code></td>
                <td>Number</td>
                <td><code>default: 10</code></td>
                <td>Maximum bugs allowed before failing quality gate.</td>
              </tr>
              <tr>
                <td><code>maxVulnerabilities</code></td>
                <td>Number</td>
                <td><code>default: 0</code></td>
                <td>Maximum security vulnerabilities allowed.</td>
              </tr>
              <tr>
                <td><code>maxCodeSmells</code></td>
                <td>Number</td>
                <td><code>default: 30</code></td>
                <td>Maximum maintainability rating code smells allowed.</td>
              </tr>
              <tr>
                <td><code>maxDuplicationDensity</code></td>
                <td>Number</td>
                <td><code>default: 5.0</code> (0 - 100)</td>
                <td>Maximum line duplication density percentage permitted.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    },
    {
      id: 'backend-apis',
      category: 'Backend APIs & Routes',
      title: '🔗 Backend REST API Catalog',
      keywords: 'backend api routes endpoints request body query auth lms student faculty submission generate ai pdf values response',
      content: (
        <div>
          <h2>Backend REST API Catalog & Schemas</h2>
          <p>
            The backend API server exposes JWT-secured endpoints grouped into modular routes namespaces. Below are the request payloads, headers, query parameters, and response schemas for all services.
          </p>

          {/* AUTHENTICATION SCHEMAS */}
          <h3 className="section-sub-title">🔑 Authentication Routes (<code>/api/auth</code>)</h3>
          
          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/auth/register</code></div>
            <div className="api-body">
              <p>Registers a new Student account. Rejects if the email address is already registered.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schemas</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Body:</strong>
                  <pre className="code-block-json">
{`{
  "studentId": "STU-987654",
  "name": "John Doe",
  "email": "john.doe@ictak.edu.in",
  "password": "StudentPassword123",
  "batchNo": "Batch 1",
  "domain": "AI & Data Science"
}`}
                  </pre>
                  <strong>Sample Response Body (201 Created):</strong>
                  <pre className="code-block-json text-green">
{`{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwZDVlYzRi...7d",
  "user": {
    "id": "60d5ec4b1234567890abcdef",
    "name": "John Doe",
    "email": "john.doe@ictak.edu.in",
    "role": "student",
    "studentId": "STU-987654",
    "batchNo": "Batch 1",
    "domain": "AI & Data Science"
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/auth/login</code></div>
            <div className="api-body">
              <p>Authenticates students, faculty, or admins. Supports password checking and identifier lookup.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schemas</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Body:</strong>
                  <pre className="code-block-json">
{`{
  "email": "admin@ictak.org",
  "password": "Admin@123"
}`}
                  </pre>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwZDVlYzRi...7d",
  "user": {
    "id": "60d5ec4b1234567890abcde8",
    "name": "ICTAK Administrator",
    "email": "admin@ictak.org",
    "username": "superadmin",
    "role": "admin"
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          {/* STUDENT SUBMISSION AND REPORTS */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>📂 Student Analysis & Submissions</h3>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/submit</code></div>
            <div className="api-body">
              <p>Clones the target git repository (supports GitHub, Bitbucket, Gitea) and schedules an asynchronous code quality check.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schemas</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Body (Public Repo):</strong>
                  <pre className="code-block-json">
{`{
  "projectName": "Final-Project",
  "repoType": "public",
  "gitAccount": "chaitra325",
  "studentId": "S2024001",
  "name": "Chaitra G",
  "email": "chaitra@college.edu"
}`}
                  </pre>
                  <strong>Sample Request Body (Private Repo):</strong>
                  <pre className="code-block-json">
{`{
  "projectName": "Secret-Repo",
  "repoType": "private",
  "gitAccount": "chaitra325",
  "gitUsername": "chaitra325",
  "gitPassword": "ghp_PersonalAccessTokenHere",
  "studentId": "S2024001",
  "name": "Chaitra G",
  "email": "chaitra@college.edu"
}`}
                  </pre>
                  <strong>Sample Response Body (202 Accepted):</strong>
                  <pre className="code-block-json text-green">
{`{
  "message": "Analysis started! This may take a few minutes.",
  "reportId": "64a2f8b5c90d8e12345678ab"
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/status/:reportId</code></div>
            <div className="api-body">
              <p>Retrieves the active scanning steps, current percentage, and log messages of a running pipeline check.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "status": "scanning",
  "projectName": "Final-Project",
  "progress": {
    "stage": "scanning",
    "current": 3,
    "total": 5,
    "message": "Running SonarQube Scanner static code analysis..."
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/generate-ai/:reportId</code></div>
            <div className="api-body">
              <p>Triggers an AI-powered code analysis that scans SonarQube quality gate logs and returns remediation suggestions.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "remediation": "### Remediation Plan\\n1. **SQL Injection Rule**: Avoid concat on line 23 of database.py. Use parameterized inputs.\\n2. **Code Smell**: Remove unused imports in train.py."
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/student/dashboard</code></div>
            <div className="api-body">
              <p>Returns statistical overview cards and quality gate check results for the authenticated student.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "reports": [
    {
      "_id": "64a2f8b5c90d8e12345678ab",
      "projectName": "Final-Project",
      "status": "done",
      "createdAt": "2026-06-29T11:41:22.000Z",
      "sonarMetrics": {
        "qualityGate": "OK",
        "bugs": 2,
        "vulnerabilities": 0,
        "codeSmells": 14,
        "coverage": 82.5,
        "complexity": 45
      }
    }
  ]
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/student/reports</code></div>
            <div className="api-body">
              <p>Returns the complete historical audit listings for all projects submitted by the logged-in student.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`[
  {
    "_id": "64a2f8b5c90d8e12345678ab",
    "projectName": "Final-Project",
    "repoType": "public",
    "status": "done",
    "createdAt": "2026-06-29T11:41:22.000Z",
    "sonarMetrics": {
      "qualityGate": "OK",
      "bugs": 2,
      "vulnerabilities": 0,
      "codeSmells": 14,
      "coverage": 82.5
    }
  }
]`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/student/active-report</code></div>
            <div className="api-body">
              <p>Retrieves details of any active pipeline scan currently processing for the logged-in student.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "_id": "64a2f8b5c90d8e12345678ab",
  "projectName": "Final-Project",
  "status": "scanning",
  "createdAt": "2026-06-29T11:58:00.000Z"
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/student/reports/:id</code></div>
            <div className="api-body">
              <p>Retrieves full detailed metrics, quality gate results, and issues line lists for a specific project report.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "_id": "64a2f8b5c90d8e12345678ab",
  "projectName": "Final-Project",
  "status": "done",
  "repoUrl": "https://github.com/chaitra325/Final-Project",
  "sonarMetrics": {
    "qualityGate": "OK",
    "bugs": 2,
    "vulnerabilities": 0,
    "codeSmells": 14,
    "coverage": 82.5,
    "duplicatedLinesDensity": 2.1
  },
  "issues": [
    {
      "message": "Remove this unused import",
      "severity": "MINOR",
      "rule": "python:S1128",
      "component": "train.py",
      "line": 4
    }
  ]
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/student/reports/:id/pdf</code></div>
            <div className="api-body">
              <p>Generates and downloads the professional PDF evaluation certificate for a student's submission.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
                <div><strong>Response Type:</strong> <code>application/pdf</code></div>
              </div>
            </div>
          </div>

          {/* FACULTY PORTAL ENDPOINTS */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>👨‍🏫 Faculty Operations & Audits (<code>/api/faculty</code>)</h3>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/dashboard</code></div>
            <div className="api-body">
              <p>Fetches global KPIs (total submissions, pass count, avg coverage) and ranking arrays across assigned student batches.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "kpis": {
    "totalSubmissions": 45,
    "passCount": 38,
    "failCount": 7,
    "avgCoverage": 74.2,
    "totalBugs": 128
  },
  "studentRankings": [
    {
      "studentId": "S2024001",
      "name": "Chaitra G",
      "passRate": 100,
      "latestBugs": 0,
      "qualityGate": "OK"
    }
  ]
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/public-dashboard</code></div>
            <div className="api-body">
              <p>Retrieves dynamic dashboard analytics including filter criteria, chronological trends, and Quality Gate ratios.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
                <div><strong>Query Parameters:</strong> <code>batchNo</code>, <code>domain</code>, <code>studentId</code> (Optional filters)</div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "kpis": {
    "totalSubmissions": 12,
    "passCount": 10,
    "failCount": 2,
    "avgCoverage": 81.2,
    "totalBugs": 18
  },
  "trendData": [
    { "createdAt": "2026-06-28", "avgBugs": 4 },
    { "createdAt": "2026-06-29", "avgBugs": 1.5 }
  ],
  "qualityGatePie": [
    { "name": "Passed", "value": 10 },
    { "name": "Failed", "value": 2 }
  ],
  "filterOptions": {
    "batches": ["Batch 1", "Batch 2"],
    "domains": ["AI & ML", "Software Testing"],
    "studentIds": ["S2024001", "S2024002"]
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/all-reports</code></div>
            <div className="api-body">
              <p>Lists all project reports from students in the faculty's batches, including quality metric snapshots and pipeline states.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
                <div><strong>Query Parameters:</strong> <code>batchNo</code>, <code>domain</code>, <code>studentId</code> (Optional filters)</div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`[
  {
    "_id": "64a2f8b5c90d8e12345678ab",
    "name": "Chaitra G",
    "studentId": "S2024001",
    "batchNo": "Batch 1",
    "domain": "AI & ML",
    "projectName": "Final-Project",
    "status": "done",
    "createdAt": "2026-06-29T11:41:22.000Z",
    "sonarMetrics": {
      "qualityGate": "OK",
      "bugs": 2,
      "coverage": 82.5
    }
  }
]`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/reports/:id/git-live</code></div>
            <div className="api-body">
              <p>Performs a live malpractice audit checking remote GitHub parent settings (fork details, collaborators) and local cloned shortlogs (authors, commit count, activity timeline).</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "source": "live_audit",
  "auditSummary": {
    "forkStatus": "FORKED",
    "parentUrl": "https://github.com/original-author/Base-Project",
    "studentCommitRatio": 0.42,
    "totalCommits": 38,
    "studentCommits": 16,
    "otherAuthorsCount": 2,
    "status": "WARNING",
    "reasons": [
      "Repository is a fork of an external project",
      "Student commit ratio (42%) is below the minimum required (50%)"
    ]
  },
  "collaborationRegistry": {
    "activeSpanDays": 14,
    "uniqueWorkDays": 4,
    "totalAuthors": 3,
    "engagementLevel": "WARNING: Single-Day Active Session",
    "timeline": [
      {
        "type": "commit",
        "date": "2026-06-29T10:15:30.000Z",
        "author": "Chaitra G",
        "message": "fixed sonar validation crash",
        "isRegisteredStudent": true
      }
    ]
  },
  "remoteMetadata": {
    "owner": "chaitra325",
    "repoName": "Final-Project",
    "isFork": true,
    "createdAt": "2026-05-15T08:00:00.000Z",
    "pushedAt": "2026-06-29T11:30:00.000Z",
    "collaborators": [
      { "login": "chaitra325", "role": "admin" }
    ]
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/reports/:id</code></div>
            <div className="api-body">
              <p>Retrieves single project static analysis details, quality values, and rules logs (Faculty detailed view).</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/export</code></div>
            <div className="api-body">
              <p>Generates and downloads a summary Excel-compatible CSV spreadsheet containing quality gate scores and metrics for all submissions.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
                <div><strong>Response Type:</strong> <code>text/csv</code></div>
              </div>
            </div>
          </div>

          {/* FACULTY STUDENT ACCOUNT MANAGEMENT */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>👥 Student Accounts Management</h3>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/students</code></div>
            <div className="api-body">
              <p>Lists all registered Student accounts belonging to the batches managed by the authenticated faculty member.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`[
  {
    "_id": "64a2e12a8b9c10456789beef",
    "studentId": "S2024001",
    "name": "Chaitra G",
    "email": "chaitra@college.edu",
    "batchNo": "Batch 1",
    "domain": "AI & ML",
    "isBlocked": false
  }
]`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/faculty/students/register</code></div>
            <div className="api-body">
              <p>Registers a new Student account directly from the Faculty dashboard.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schemas</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Body:</strong>
                  <pre className="code-block-json">
{`{
  "studentId": "S2024002",
  "name": "Arjun Kumar",
  "email": "arjun@college.edu",
  "password": "Password999",
  "batchNo": "Batch 1",
  "domain": "Software Testing"
}`}
                  </pre>
                  <strong>Sample Response Body (201 Created):</strong>
                  <pre className="code-block-json text-green">
{`{
  "message": "Student registered successfully",
  "student": {
    "id": "64a2f8b5c90d8e12345678ff",
    "studentId": "S2024002",
    "name": "Arjun Kumar",
    "email": "arjun@college.edu",
    "batchNo": "Batch 1",
    "domain": "Software Testing"
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method patch">PATCH</span> <code>/api/faculty/students/:id/block</code></div>
            <div className="api-body">
              <p>Toggles the blocking status of a student account. Blocked students cannot authenticate or submit code scans.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "message": "Student block status toggled successfully",
  "isBlocked": true
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method delete">DELETE</span> <code>/api/faculty/students/:id</code></div>
            <div className="api-body">
              <p>Removes a student account and wipes their scan reports history from the system database.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          {/* FACULTY MANAGEMENT FOR SYSTEM ADMIN */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>⚙️ Faculty Accounts Management (Admin-only <code>/api/faculty/manage</code>)</h3>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/faculty/manage</code></div>
            <div className="api-body">
              <p>Creates a new Faculty coordinator account and assigns batch boundaries.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schemas</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Body:</strong>
                  <pre className="code-block-json">
{`{
  "name": "Dr. Sarah Jenkins",
  "email": "jenkins@college.edu",
  "password": "FacultyPassword123",
  "assignedBatches": ["Batch 1", "Batch 3"]
}`}
                  </pre>
                  <strong>Sample Response Body (201 Created):</strong>
                  <pre className="code-block-json text-green">
{`{
  "message": "Faculty account created successfully",
  "faculty": {
    "id": "64a2f8b5c90d8e12345678ee",
    "name": "Dr. Sarah Jenkins",
    "email": "jenkins@college.edu",
    "role": "faculty",
    "assignedBatches": ["Batch 1", "Batch 3"]
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/manage</code></div>
            <div className="api-body">
              <p>Lists all registered Faculty accounts and their assigned boundaries.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method put">PUT</span> <code>/api/faculty/manage/:id</code></div>
            <div className="api-body">
              <p>Updates details and batch credentials of an existing Faculty member.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method delete">DELETE</span> <code>/api/faculty/manage/:id</code></div>
            <div className="api-body">
              <p>Deletes a Faculty account. Does not delete student submissions.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          {/* LMS SYSTEM INTEGRATION APIs */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>🔌 LMS Connection & Single Sign-On (<code>/api/lms</code>)</h3>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/lms/config</code></div>
            <div className="api-body">
              <p>Retrieves the active OIDC Identity Provider setup values (Issuer URL, Client ID, Redirect URIs).</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "protocol": "oauth2",
  "lmsName": "Moodle LMS",
  "issuerUrl": "https://moodle.college.edu",
  "clientId": "codeq-analyzer-client",
  "appTrustToken": "trust_tok_987654321..."
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/lms/config</code></div>
            <div className="api-body">
              <p>Saves/updates administrative SAML2 or OAuth2.0 authentication profiles.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/lms/generate-trust-token</code></div>
            <div className="api-body">
              <p>Generates a new secure <code>App_Trust_Token</code> to authenticate widget sync dashboards from external LMS services.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/lms/test-connection</code></div>
            <div className="api-body">
              <p>Performs a live latency ping and metadata endpoint query check to the configured LMS.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "success": true,
  "latency": 32,
  "details": "Connection established. OpenID configuration loaded from moodle.college.edu/.well-known/openid-configuration"
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/lms/stats</code></div>
            <div className="api-body">
              <p>Returns the SSO log history representing the last 50 identity synchronization actions (IPs, users, dates, payloads).</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/lms/portal-data</code></div>
            <div className="api-body">
              <p>Secure bidirectional data sync endpoint queried by outer LMS widgets to list scorecards and totals. Requires the App Trust Token.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;App_Trust_Token&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "applicationName": "CodeQuality Analyzer",
  "connectionStatus": "Operational",
  "metrics": {
    "totalSubmissions": 142,
    "passedSubmissions": 112,
    "successRate": 78.9
  },
  "latestSubmissions": [
    {
      "projectName": "Final-Project",
      "student": "Chaitra G",
      "studentId": "S2024001",
      "qualityGate": "OK",
      "bugs": 2,
      "createdAt": "2026-06-29T11:41:22.000Z"
    }
  ]
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          {/* SONARQUBE CONFIGURATION ENDPOINTS */}
          <h3 className="section-sub-title" style={{ marginTop: '2.5rem' }}>⚙️ SonarQube Custom Configurations (<code>/api/faculty</code>)</h3>
          
          <div className="api-block">
            <div className="api-header"><span className="api-method get">GET</span> <code>/api/faculty/sonar-config</code></div>
            <div className="api-body">
              <p>Retrieves the active SonarQube server host, access token, file exclusions, and quality gate parameters from MongoDB. Falls back to default environment variables if empty.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "sonarHost": "http://sonarqube:9000",
  "sonarToken": "sqa_98f4a1324ef6c0...",
  "globalExclusions": ["**/node_modules/**", "**/dist/**"],
  "testInclusions": ["**/*.test.js", "**/*.spec.js"],
  "qualityGateEnabled": true,
  "minCoverage": 60,
  "maxBugs": 5,
  "maxVulnerabilities": 0,
  "maxCodeSmells": 20,
  "maxDuplicationDensity": 8.5
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/faculty/sonar-config</code></div>
            <div className="api-body">
              <p>Saves or updates custom connection URLs, scanner file scopes, and quality gate metrics criteria. Restricted to administrators.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Request & Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Request Payload:</strong>
                  <pre className="code-block-json">
{`{
  "sonarHost": "http://sonarqube:9000",
  "sonarToken": "sqa_98f4a1324ef6c0...",
  "globalExclusions": ["**/node_modules/**"],
  "testInclusions": ["**/*.test.js"],
  "qualityGateEnabled": true,
  "minCoverage": 80
}`}
                  </pre>
                  <strong style={{ marginTop: '0.5rem', display: 'block' }}>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "message": "SonarQube configurations saved successfully",
  "config": {
    "sonarHost": "http://sonarqube:9000",
    "qualityGateEnabled": true,
    "minCoverage": 80,
    "maxBugs": 10
  }
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>

          <div className="api-block">
            <div className="api-header"><span className="api-method post">POST</span> <code>/api/faculty/sonar-config/test-connection</code></div>
            <div className="api-body">
              <p>Pings the specified SonarQube host using standard Basic Authentication credentials to check validity before saving settings.</p>
              <div className="api-meta">
                <div><strong>Headers:</strong> <code>Authorization: Bearer &lt;JWT&gt;, Content-Type: application/json</code></div>
              </div>
              <details className="api-details">
                <summary>🔍 View Response Schema</summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <strong>Sample Response Body (200 OK):</strong>
                  <pre className="code-block-json text-green">
{`{
  "success": true,
  "message": "Connection successful! Authenticated as admin"
}`}
                  </pre>
                </div>
              </details>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'frontend-integration',
      category: 'Frontend Integration',
      title: '💻 Frontend Architecture & State Management',
      keywords: 'frontend react routing state auth context progress context axios interceptors global styles layout pages components integration',
      content: (
        <div>
          <h2>Frontend Architecture & Client Integrations</h2>
          <p>
            The user interface is engineered as a Single Page Application (SPA) powered by React 18 and Vite. It integrates client-side routing, global contexts, and custom HTTP interceptors to coordinate security, data fetching, and state management.
          </p>

          <h3 className="section-sub-title">1. Context Providers & Global State</h3>
          <p className="schema-desc">Global state values are shared downstream via React Context API to ensure unified session and progress tracking.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Context Name</th>
                <th>State Values & Hooks</th>
                <th>Integration Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Auth Context</strong> (<code>AuthContext.jsx</code>)</td>
                <td>
                  <code>user</code> (object), <code>token</code> (string), <code>login()</code>, <code>logout()</code>
                </td>
                <td>
                  Maintains the logged-in session, persists JWT credentials in local storage, decodes roles for route guarding, and coordinates user signouts.
                </td>
              </tr>
              <tr>
                <td><strong>Progress Context</strong> (<code>ProgressContext.jsx</code>)</td>
                <td>
                  <code>activeReport</code> (object), <code>refreshActiveReport()</code>
                </td>
                <td>
                  Monitors active scanning pipeline tasks. Initiates status polling across tabs to ensure student UI redirects automatically once analysis completes.
                </td>
              </tr>
            </tbody>
          </table>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>2. Client-Side Routing & Page Access Map (<code>App.jsx</code>)</h3>
          <p className="schema-desc">Vite and React Router DOM manage URL transitions. Routes are secured via the <code>ProtectedRoute</code> wrapper component.</p>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Route Path</th>
                <th>Role Guard Constraint</th>
                <th>Component Page Target</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>/</code></td>
                <td>Public</td>
                <td><code>Landing.jsx</code></td>
                <td>Core portal introduction layout featuring landing metrics and vectors.</td>
              </tr>
              <tr>
                <td><code>/login</code></td>
                <td>Public (Unauthenticated)</td>
                <td><code>Login.jsx</code></td>
                <td>Secured sign-in gateway for students, coordinators, and administrators.</td>
              </tr>
              <tr>
                <td><code>/student/dashboard</code></td>
                <td>Student Required</td>
                <td><code>StudentDashboard.jsx</code></td>
                <td>Student panel displaying submission lists, failed traces, and KPIs.</td>
              </tr>
              <tr>
                <td><code>/student/reports</code></td>
                <td>Student Required</td>
                <td><code>ReportHistory.jsx</code></td>
                <td>Self-analysis history panel housing filters and Recharts line charts.</td>
              </tr>
              <tr>
                <td><code>/submit</code></td>
                <td>Student Required</td>
                <td><code>SubmissionForm.jsx</code></td>
                <td>Repository analysis submission gateway and loading progress stepper.</td>
              </tr>
              <tr>
                <td><code>/faculty/dashboard</code></td>
                <td>Faculty Required</td>
                <td><code>FacultyDashboard.jsx</code></td>
                <td>Faculty metrics overview, improvement graphs, and rankings.</td>
              </tr>
              <tr>
                <td><code>/faculty/reports/:id</code></td>
                <td>Faculty Required</td>
                <td><code>FacultyReportView.jsx</code></td>
                <td>Detailed static analysis issues browser and Git auditing integrity popup.</td>
              </tr>
              <tr>
                <td><code>/faculty/students</code></td>
                <td>Faculty/Admin Required</td>
                <td><code>ManageStudents.jsx</code></td>
                <td>Batches rosters, registry prompts, and user block modifiers.</td>
              </tr>
              <tr>
                <td><code>/faculty/system-documentation</code></td>
                <td>Faculty/Admin Required</td>
                <td><code>SystemDocumentation.jsx</code></td>
                <td>Interactive search documentation and full schemas guide.</td>
              </tr>
              <tr>
                <td><code>/faculty/sonar-config</code></td>
                <td>Admin Required</td>
                <td><code>SonarConfig.jsx</code></td>
                <td>Dynamic SonarQube host URLs, file exclusion sets, and custom Quality Gate limits configuration dashboard.</td>
              </tr>
            </tbody>
          </table>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>3. HTTP Axios Interceptors (<code>api/axios.js</code>)</h3>
          <p className="schema-desc">API calls are managed by a central Axios instance configured with global interceptors for security and error handling.</p>
          <ul>
            <li>
              <strong>Authorization Injection Request Interceptor:</strong>
              <p style={{ marginTop: '0.25rem', color: 'var(--text-muted)' }}>
                Intercepts outbound HTTP requests. Reads the active JWT credentials from browser local storage and dynamically appends it as a Bearer token:
              </p>
              <pre className="code-block-json" style={{ background: '#1e222b', color: '#abb2bf', border: '1px solid var(--bg-border)', margin: '0.5rem 0' }}>
{`config.headers.Authorization = \`Bearer \${token}\`;`}
              </pre>
            </li>
            <li>
              <strong>Auth Failure Response Interceptor:</strong>
              <p style={{ marginTop: '0.25rem', color: 'var(--text-muted)' }}>
                Monitors API responses globally. If any request returns an HTTP status of <code>401 Unauthorized</code>, the interceptor automatically fires a session logout event and redirects the browser back to the login portal.
              </p>
            </li>
          </ul>

          <h3 className="section-sub-title" style={{ marginTop: '2rem' }}>4. UI Modals & Live Component Integrations</h3>
          <p className="schema-desc">Coordinated interfaces connecting user actions to backend routes.</p>
          <ul>
            <li>
              <strong>Git Integrity Auditing Modal:</strong> Queries the backend <code>/reports/:id/git-live</code> route when opened. Parses commits shortlogs, fork statuses, and collaborator permissions dynamically into an engagement indicator and activity stream timeline.
            </li>
            <li>
              <strong>Submission Error Details Modal:</strong> Binds failed analysis records to an inspect modal. Renders full raw traceback messages in scrollable preformatted containers to aid troubleshooting.
            </li>
          </ul>
        </div>
      )
    },
    {
      id: 'config-values',
      category: 'Configuration & Values',
      title: '🔑 System Environment Variables & Limits',
      keywords: 'configuration env variables jwt secret database limits credentials ports values sonar host gitea',
      content: (
        <div>
          <h2>System Environment Variables & Limits</h2>
          <p>
            System behaviors are controlled via environment settings configured in the backend <code>.env</code> file.
          </p>

          <table className="docs-table">
            <thead>
              <tr>
                <th>Env Variable Key</th>
                <th>Default Context Value</th>
                <th>System Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>PORT</code></td>
                <td><code>5000</code></td>
                <td>Port for the backend Express application listener.</td>
              </tr>
              <tr>
                <td><code>JWT_SECRET</code></td>
                <td><code>jwt_secret_hash_...</code></td>
                <td>Key used to cryptographically sign and verify authentication web tokens.</td>
              </tr>
              <tr>
                <td><code>MONGO_URI</code></td>
                <td><code>mongodb://...</code></td>
                <td>MongoDB connection address including authentication database schemas.</td>
              </tr>
              <tr>
                <td><code>SONAR_HOST</code></td>
                <td><code>http://sonarqube:9000</code></td>
                <td>Target host address of the static code analyzer service.</td>
              </tr>
              <tr>
                <td><code>GIT_LOCAL_ENABLED</code></td>
                <td><code>false</code></td>
                <td>Enables or disables scanning of repositories from the local Gitea instance.</td>
              </tr>
              <tr>
                <td><code>ENABLE_MALPRACTICE_AUDIT</code></td>
                <td><code>true</code></td>
                <td>Enables commit history checks, plagiarism analysis, and clone author mapping.</td>
              </tr>
              <tr>
                <td><code>MIN_STUDENT_COMMIT_RATIO</code></td>
                <td><code>0.50</code></td>
                <td>Required commit proportion written by the student to pass audit checking.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    }
  ];

  // Search filter handler
  const filteredDocs = searchQuery.trim() === ''
    ? docSections
    : docSections.filter(section => 
        section.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        section.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        section.keywords.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        
        {/* Page Header */}
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>{SVGIcons.Overview} System Documentation</h1>
            <p>Complete guide of the CodeQuality Analyzer framework, microservice layout, API catalogs, database structures, and configurations.</p>
          </div>
          <div>
            <button 
              className="btn btn-primary" 
              onClick={handlePrint}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '42px' }}
            >
              {SVGIcons.Doc} Export PDF
            </button>
          </div>
        </div>

        {/* Global Live Search Bar */}
        <div className="docs-search-bar" style={{ marginBottom: '2rem' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.2rem', color: 'var(--text-muted)' }}>🔍</span>
            <input 
              className="form-input" 
              type="text" 
              placeholder="Search sections (e.g. database, APIs, JWT, environment variables)..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem', height: '48px', fontSize: '1rem', border: '1px solid var(--bg-border)', borderRadius: '12px', background: 'var(--bg-surface)', transition: 'all 0.2s' }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {searchQuery.trim() !== '' ? (
          /* Search Results View */
          <div className="search-results-container fade-up">
            <div style={{ fontWeight: '700', fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
              Found {filteredDocs.length} matching sections:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {filteredDocs.map(section => (
                <div key={section.id} className="card doc-result-card" style={{ borderLeft: '4px solid var(--accent)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '0.5rem' }}>
                    {section.category}
                  </div>
                  {section.content}
                </div>
              ))}
              {filteredDocs.length === 0 && (
                <div className="empty-state">
                  <span className="icon">🔍</span>
                  <h3>No matches found</h3>
                  <p>Try searching for words like "API", "Schema", "OIDC", "Report", or "Environment".</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Standard Tabs Explorer View */
          <div className="docs-explorer-grid">
            
            {/* Sidebar Navigation */}
            <div className="docs-nav-menu">
              {docSections.map(section => (
                <button
                  key={section.id}
                  className={`docs-nav-item ${activeSection === section.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(section.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: activeSection === section.id ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {{
                      overview: SVGIcons.Overview,
                      architecture: SVGIcons.Architecture,
                      'db-schema': SVGIcons.Database,
                      'backend-apis': SVGIcons.API,
                      'frontend-integration': SVGIcons.Frontend,
                      'config-values': SVGIcons.Config,
                    }[section.id]}
                  </span>
                  <span>{section.category}</span>
                </button>
              ))}
            </div>

            {/* Document Content Box */}
            <div className="card docs-content-card fade-up">
              {docSections.find(s => s.id === activeSection)?.content}
            </div>
          </div>
        )}
      </main>

      <style>{`
        .docs-explorer-grid {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 2rem;
          align-items: start;
        }
        @media(max-width: 900px) {
          .docs-explorer-grid {
            grid-template-columns: 1fr;
          }
        }
        .docs-nav-menu {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          background: var(--bg-surface);
          border: 1px solid var(--bg-border);
          padding: 0.75rem;
          border-radius: var(--radius-lg);
        }
        .docs-nav-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          border-radius: var(--radius);
          border: none;
          background: transparent;
          color: var(--text-muted);
          font-weight: 600;
          font-size: 0.9rem;
          text-align: left;
          cursor: pointer;
          transition: all var(--transition);
        }
        .docs-nav-item:hover {
          color: var(--accent);
          background: var(--accent-dim);
        }
        .docs-nav-item.active {
          color: var(--accent);
          background: var(--accent-dim);
        }
        .docs-content-card {
          min-height: 500px;
          padding: 2.25rem 2.5rem;
        }
        .docs-content-card h2 {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: 0.75rem;
          border-bottom: 2px solid var(--bg-border);
          padding-bottom: 0.5rem;
        }
        .section-sub-title {
          font-size: 1.15rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-top: 1.5rem;
          margin-bottom: 0.5rem;
        }
        .schema-desc {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 0.75rem;
        }
        .docs-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.85rem;
          margin-bottom: 1.5rem;
        }
        .docs-table th {
          background: var(--bg-elevated);
          padding: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          font-size: 0.7rem;
          color: var(--text-muted);
          border-bottom: 2px solid var(--bg-border);
          text-align: left;
        }
        .docs-table td {
          padding: 0.75rem;
          border-bottom: 1px solid var(--bg-border);
          color: var(--text-primary);
        }
        .docs-table tr:last-child td {
          border-bottom: none;
        }
        .alert {
          padding: 1.25rem;
          border-radius: var(--radius);
          margin: 1.5rem 0;
          border-left: 4px solid;
        }
        .alert-info {
          background: var(--accent-dim);
          border-color: var(--accent);
          color: var(--text-primary);
        }
        .alert-info ul {
          margin-top: 0.5rem;
          padding-left: 1.25rem;
        }
        .alert-info li {
          margin-bottom: 0.35rem;
          font-size: 0.85rem;
        }
        .api-block {
          background: var(--bg-elevated);
          border: 1px solid var(--bg-border);
          border-radius: 8px;
          margin-bottom: 1rem;
          overflow: hidden;
        }
        .api-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 1rem;
          font-family: monospace;
          font-size: 0.9rem;
          border-bottom: 1px solid var(--bg-border);
          font-weight: bold;
        }
        .api-method {
          font-size: 0.7rem;
          font-weight: 800;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          color: white;
        }
        .api-method.get { background: #3182ce; }
        .api-method.post { background: #38a169; }
        .api-method.patch { background: #dd6b20; }
        .api-method.put { background: #805ad5; }
        .api-method.delete { background: #e53e3e; }
        .api-body {
          padding: 1.25rem;
          font-size: 0.85rem;
        }
        .api-meta {
          display: flex;
          gap: 1rem;
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 0.4rem;
          margin-bottom: 0.75rem;
        }
        .api-details {
          border-top: 1px dashed var(--bg-border);
          padding-top: 0.75rem;
          margin-top: 0.5rem;
        }
        .api-details summary {
          font-weight: 700;
          color: var(--accent);
          cursor: pointer;
          outline: none;
          user-select: none;
          font-size: 0.82rem;
        }
        .api-details summary:hover {
          text-decoration: underline;
        }
        .code-block-json {
          background: #282c34;
          color: #abb2bf;
          padding: 0.85rem 1rem;
          border-radius: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.78rem;
          overflow-x: auto;
          margin-top: 0.5rem;
          margin-bottom: 0.75rem;
          white-space: pre;
          line-height: 1.4;
          border: 1px solid #1e222b;
        }
        .code-block-json.text-green {
          color: #98c379;
        }
        .arch-map {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
          background: var(--bg-elevated);
          padding: 2rem;
          border-radius: var(--radius-lg);
          border: 1px solid var(--bg-border);
          margin: 1.5rem 0;
        }
        .arch-row {
          display: flex;
          gap: 2rem;
          width: 100%;
          justify-content: center;
        }
        .arch-services-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
          gap: 1rem;
          width: 100%;
        }
        .arch-node {
          padding: 0.85rem 1.25rem;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 700;
          text-align: center;
          border: 1px solid;
          min-width: 120px;
        }
        .arch-node.proxy { background: #ecc94b; border-color: #d69e2e; color: #744210; width: 60%; }
        .arch-node.frontend { background: rgba(99,179,237,0.15); border-color: #63b3ed; color: #2b6cb0; width: 45%; }
        .arch-node.backend { background: rgba(72,187,120,0.15); border-color: #48bb78; color: #276749; width: 45%; }
        .arch-node.service { background: var(--bg-surface); border-color: var(--bg-border); color: var(--text-muted); }
        .arch-connector {
          font-size: 1.25rem;
          font-weight: bold;
          color: var(--text-muted);
        }
        .doc-result-card {
          padding: 1.5rem 2rem;
        }
        .doc-result-card h2 {
          font-size: 1.3rem;
          font-weight: 800;
          margin-bottom: 0.5rem;
          border-bottom: 1px solid var(--bg-border);
          padding-bottom: 0.25rem;
        }

        @media print {
          .sidebar, .docs-search-bar, .docs-nav-menu, .btn, button {
            display: none !important;
          }
          .main-content {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          .app-layout {
            display: block !important;
          }
          .docs-explorer-grid {
            display: block !important;
          }
          .docs-content-card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          pre, code {
            white-space: pre-wrap !important;
            word-break: break-all !important;
            background: #f8fafc !important;
            color: #0f172a !important;
            border: 1px solid #e2e8f0 !important;
          }
          .api-block {
            page-break-inside: avoid !important;
            border: 1px solid #e2e8f0 !important;
            margin-bottom: 1.5rem !important;
          }
          .docs-table {
            page-break-inside: auto !important;
          }
          .docs-table tr {
            page-break-inside: avoid !important;
            page-break-after: auto !important;
          }
        }
      `}</style>
    </div>
  );
}
