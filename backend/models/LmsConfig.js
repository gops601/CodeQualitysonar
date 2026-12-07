const mongoose = require('mongoose');

const lmsConfigSchema = new mongoose.Schema(
  {
    protocol: { 
      type: String, 
      enum: ['oauth2', 'saml2'], 
      default: 'oauth2' 
    },
    lmsName: { 
      type: String, 
      default: 'ICTAK Moodle LMS' 
    },
    issuerUrl: { 
      type: String, 
      default: 'http://localhost:5173' 
    },
    clientId: { 
      type: String, 
      default: 'codequality-app-client-id' 
    },
    clientSecret: { 
      type: String, 
      default: 'lms_secret_trust_token_secure_xyz123' 
    },
    authEndpoint: { 
      type: String, 
      default: '/lms-mock-login' 
    },
    tokenEndpoint: { 
      type: String, 
      default: 'http://localhost:5000/api/lms/mock-token' 
    },
    userinfoEndpoint: { 
      type: String, 
      default: 'http://localhost:5000/api/lms/mock-userinfo' 
    },
    
    // Attribute mapping for SSO sync
    attributeEmail: { type: String, default: 'email' },
    attributeName: { type: String, default: 'name' },
    attributeRole: { type: String, default: 'role' },
    attributeStudentId: { type: String, default: 'studentId' },
    
    // Application Trust parameters (for two-way communication / API data extraction)
    appTrustToken: { 
      type: String, 
      required: true 
    },
    trustTokenExpiry: { 
      type: Date 
    },
    
    // Features configuration
    isEnabled: { 
      type: Boolean, 
      default: true 
    },
    
    // Statistics counters
    totalLogins: { type: Number, default: 0 },
    studentLogins: { type: Number, default: 0 },
    facultyLogins: { type: Number, default: 0 },
    lastSyncTime: { type: Date },
    
    // SSO transaction/audit logs
    logs: [
      {
        timestamp: { type: Date, default: Date.now },
        username: String,
        email: String,
        role: String,
        status: { type: String, enum: ['success', 'failure'] },
        ipAddress: String,
        details: String,
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('LmsConfig', lmsConfigSchema);
