const crypto = require('crypto');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const LmsConfig = require('../models/LmsConfig');
const User = require('../models/User');
const Report = require('../models/Report');

// Helper to sign JWT
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Get or Seed default LMS Config
const getOrCreateConfig = async () => {
  let config = await LmsConfig.findOne();
  if (!config) {
    const defaultToken = crypto.randomBytes(32).toString('hex');
    config = await LmsConfig.create({
      appTrustToken: defaultToken,
      trustTokenExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
    });
  }
  return config;
};

// GET /api/lms/config
exports.getLmsConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateConfig();
    res.json(config);
  } catch (err) { next(err); }
};

// POST /api/lms/config
exports.updateLmsConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateConfig();
    const fields = [
      'protocol', 'lmsName', 'issuerUrl', 'clientId', 'clientSecret',
      'authEndpoint', 'tokenEndpoint', 'userinfoEndpoint',
      'attributeEmail', 'attributeName', 'attributeRole', 'attributeStudentId',
      'isEnabled'
    ];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        config[field] = req.body[field];
      }
    });

    await config.save();
    res.json({ message: 'LMS Configuration updated successfully', config });
  } catch (err) { next(err); }
};

// POST /api/lms/generate-trust-token
exports.generateTrustToken = async (req, res, next) => {
  try {
    const config = await getOrCreateConfig();
    config.appTrustToken = crypto.randomBytes(32).toString('hex');
    config.trustTokenExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
    await config.save();
    res.json({ 
      message: 'New application trust token generated', 
      appTrustToken: config.appTrustToken,
      expiry: config.trustTokenExpiry
    });
  } catch (err) { next(err); }
};

// POST /api/lms/test-connection
exports.testLmsConnection = async (req, res, next) => {
  try {
    const { issuerUrl, protocol } = req.body;
    if (!issuerUrl) {
      return res.status(400).json({ success: false, message: 'Issuer URL is required' });
    }

    const startTime = Date.now();
    let reachability = false;
    let latency = 0;
    let details = '';
    let certTrusted = false;

    // Direct check logic, with mock simulation for localhost / mock domains
    const isMock = issuerUrl.includes('localhost') || issuerUrl.includes('127.0.0.1') || issuerUrl.includes('mock') || issuerUrl.includes('example.com');

    if (isMock) {
      // Simulate real delay
      await new Promise(resolve => setTimeout(resolve, 300));
      reachability = true;
      latency = Date.now() - startTime + 8; // add static small offset
      details = 'Mock handshake validation successful. OIDC endpoints reachable.';
      certTrusted = true;
    } else {
      try {
        const response = await axios.get(issuerUrl, { timeout: 5000 });
        reachability = true;
        latency = Date.now() - startTime;
        details = `Server responded with HTTP ${response.status} (${response.statusText})`;
        certTrusted = issuerUrl.startsWith('https://');
      } catch (err) {
        reachability = false;
        latency = Date.now() - startTime;
        details = `Connection failed: ${err.message}`;
        certTrusted = false;
      }
    }

    res.json({
      success: reachability,
      latency,
      protocol,
      details,
      certificateTrusted: certTrusted,
      timestamp: new Date()
    });
  } catch (err) { next(err); }
};

// GET /api/lms/stats
exports.getLmsStats = async (req, res, next) => {
  try {
    const config = await getOrCreateConfig();
    
    // Calculate aggregate metrics
    const totalUsers = await User.countDocuments();
    const students = await User.countDocuments({ role: 'student' });
    const faculty = await User.countDocuments({ role: 'faculty' });

    res.json({
      totalLogins: config.totalLogins,
      studentLogins: config.studentLogins,
      facultyLogins: config.facultyLogins,
      lastSyncTime: config.lastSyncTime,
      isEnabled: config.isEnabled,
      userDatabase: {
        totalUsers,
        students,
        faculty
      },
      recentLogs: config.logs.slice(-10).reverse() // Last 10 logs
    });
  } catch (err) { next(err); }
};

// GET /api/lms/sso-login
exports.ssoLogin = async (req, res, next) => {
  try {
    const config = await getOrCreateConfig();
    if (!config.isEnabled) {
      return res.status(400).send('SSO Single Sign-On is disabled by the administrator.');
    }

    // Determine authorization url
    // For production OIDC, this redirects to the LMS authorization url with query params
    // In our case, we will redirect directly to our client mock login simulator to show the flow
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    
    // For simulation, we redirect back to the client-side LMS simulation page
    // Passing configuration details so it knows where to return
    const ssoRedirectUrl = `${clientUrl}/lms-mock-login`;
    res.redirect(ssoRedirectUrl);
  } catch (err) { next(err); }
};

// GET /api/lms/sso-callback
exports.ssoCallback = async (req, res, next) => {
  const config = await getOrCreateConfig();
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

  try {
    // If SSO is disabled
    if (!config.isEnabled) {
      return res.redirect(`${clientUrl}/login?sso_error=SSO is disabled`);
    }

    const { email, name, role, studentId, batchNo, domain, protocol } = req.query;

    if (!email || !name || !role) {
      config.logs.push({
        username: 'Unknown',
        email: email || 'N/A',
        role: role || 'N/A',
        status: 'failure',
        ipAddress: ip,
        details: 'SSO request missing required attributes (email, name, role)'
      });
      await config.save();
      return res.redirect(`${clientUrl}/login?sso_error=Missing SSO authentication details`);
    }

    // Map role
    const finalRole = (role.toLowerCase() === 'admin' || role.toLowerCase() === 'faculty') ? 'faculty' : 'student';

    // Find or create user
    let user = await User.findOne({ email: email.toLowerCase() });
    let action = 'synchronized';

    if (!user) {
      action = 'provisioned';
      // Create user
      const userData = {
        role: finalRole,
        name,
        email: email.toLowerCase(),
        password: crypto.randomBytes(16).toString('hex'), // Secure random password
        batchNo: batchNo || 'Batch 1',
        domain: domain || 'General Stack'
      };

      if (finalRole === 'student') {
        userData.studentId = studentId || `STU-${Date.now().toString().slice(-6)}`;
      } else {
        userData.username = email.split('@')[0];
        userData.assignedBatches = batchNo ? batchNo.split(',').map(b => b.trim()) : ['Batch 1'];
      }

      user = await User.create(userData);
    } else {
      // Sync names/details
      user.name = name;
      if (finalRole === 'student') {
        if (studentId) user.studentId = studentId;
        if (batchNo) user.batchNo = batchNo;
      } else if (finalRole === 'faculty') {
        if (batchNo) user.assignedBatches = batchNo.split(',').map(b => b.trim());
      }
      await user.save();
    }

    // Update stats
    config.totalLogins += 1;
    if (finalRole === 'student') {
      config.studentLogins += 1;
    } else {
      config.facultyLogins += 1;
    }
    config.lastSyncTime = new Date();

    // Log audit trail
    config.logs.push({
      username: user.studentId || user.username || user.name,
      email: user.email,
      role: user.role,
      status: 'success',
      ipAddress: ip,
      details: `User account ${action} via ${protocol || config.protocol} SSO successfully.`
    });

    await config.save();

    // Issue JWT
    const token = signToken(user._id);

    // Build redirect payload
    const userPayload = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      username: user.username,
      studentId: user.studentId,
      batchNo: user.batchNo,
      domain: user.domain
    };

    res.redirect(`${clientUrl}/login?sso_token=${token}&sso_user=${encodeURIComponent(JSON.stringify(userPayload))}`);
  } catch (err) {
    console.error('SSO Callback error:', err);
    config.logs.push({
      username: 'System',
      email: 'N/A',
      role: 'N/A',
      status: 'failure',
      ipAddress: ip,
      details: `Internal callback handling error: ${err.message}`
    });
    await config.save();
    res.redirect(`${clientUrl}/login?sso_error=SSO execution error`);
  }
};

// GET /api/lms/portal-data
// Secure API allowing LMS portal widget to pull metrics using application trust token
exports.getLmsPortalData = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized. App Trust Token required.' });
    }

    const token = authHeader.split(' ')[1];
    const config = await getOrCreateConfig();

    if (token !== config.appTrustToken) {
      return res.status(403).json({ message: 'Forbidden. Invalid trust credentials.' });
    }

    // Check token expiry if set
    if (config.trustTokenExpiry && new Date() > config.trustTokenExpiry) {
      return res.status(403).json({ message: 'Forbidden. App Trust Token has expired.' });
    }

    // Gather statistics for LMS portal widget display
    const totalSubmissions = await Report.countDocuments();
    const passedSubmissions = await Report.countDocuments({ 'sonarMetrics.qualityGate': 'OK' });
    const failedSubmissions = await Report.countDocuments({ 'sonarMetrics.qualityGate': { $ne: 'OK' } });
    
    // Fetch last 5 project submissions for summary feed
    const rawReports = await Report.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('student', 'name email studentId');

    const feed = rawReports.map(r => ({
      projectName: r.projectName,
      student: r.student?.name || 'Unknown',
      studentId: r.student?.studentId || 'N/A',
      status: r.status,
      qualityGate: r.sonarMetrics?.qualityGate || 'N/A',
      bugs: r.sonarMetrics?.bugs ?? 0,
      vulnerabilities: r.sonarMetrics?.vulnerabilities ?? 0,
      codeSmells: r.sonarMetrics?.codeSmells ?? 0,
      createdAt: r.createdAt
    }));

    res.json({
      applicationName: 'CodeQuality Analyzer',
      connectionStatus: 'Operational',
      trustEstablished: true,
      metrics: {
        totalSubmissions,
        passedSubmissions,
        failedSubmissions,
        successRate: totalSubmissions ? parseFloat(((passedSubmissions / totalSubmissions) * 100).toFixed(1)) : 0
      },
      latestSubmissions: feed
    });
  } catch (err) { next(err); }
};

// GET /api/lms/sso-token?token=<JWT>
// One-click sign-in from the ICTAK project portal. The token is an HS256 JWT signed with SSO_SHARED_SECRET
// (claims: iss=ictak-pms, exp, email, name, studentId, batchNo, domain). Students only.
exports.ssoToken = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const fail = (msg) => res.redirect(`${clientUrl}/login?sso_error=${encodeURIComponent(msg)}`);
  try {
    const secret = process.env.SSO_SHARED_SECRET;
    if (!secret || secret.length < 32) return fail('Single sign-on is not configured');
    let claims;
    try {
      claims = jwt.verify(String(req.query.token || ''), secret, { algorithms: ['HS256'], issuer: 'ictak-pms' });
    } catch {
      return fail('The sign-in link has expired. Open it again from the ICTAK portal.');
    }
    if (!claims.exp || claims.exp - Math.floor(Date.now() / 1000) > 600) return fail('Invalid sign-in link');
    const email = String(claims.email || '').trim().toLowerCase();
    if (!email || !claims.name) return fail('Missing identity details');

    let user = await User.findOne({ email });
    if (user && user.role !== 'student') return fail('Staff accounts sign in with their password');
    if (user && user.isBlocked) return fail('Your account is blocked. Please contact the administrator.');
    if (!user) {
      user = await User.create({
        role: 'student', name: claims.name, email,
        studentId: claims.studentId || `STU-${Date.now().toString().slice(-6)}`,
        batchNo: claims.batchNo || undefined, domain: claims.domain || undefined,
        password: crypto.randomBytes(24).toString('hex'),   // never used: sign-in is through the ICTAK portal
      });
    } else {
      user.name = claims.name;
      if (claims.studentId) user.studentId = claims.studentId;
      if (claims.batchNo) user.batchNo = claims.batchNo;
      if (claims.domain) user.domain = claims.domain;
      await user.save();
    }
    const payload = { id: user._id, name: user.name, email: user.email, role: user.role, username: user.username,
                      studentId: user.studentId, batchNo: user.batchNo, domain: user.domain };
    res.redirect(`${clientUrl}/login?sso_token=${signToken(user._id)}&sso_user=${encodeURIComponent(JSON.stringify(payload))}`);
  } catch (err) {
    console.error('SSO token error:', err);
    fail('SSO execution error');
  }
};
