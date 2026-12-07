import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

export default function StudentList() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [loading, setL] = useState(true);
  const [showReg, setShowReg] = useState(false);
  const [form, setForm] = useState({ studentId: '', name: '', email: '', password: '', batchNo: '', domain: '' });
  const [importErrors, setImportErrors] = useState([]);
  const [duplicateModal, setDuplicateModal] = useState(null); // null or { duplicates: [...], parsedData: [...] }
  const navigate = useNavigate();

  const fetchStudents = async () => {
    try {
      const { data } = await api.get('/faculty/students');
      setStudents(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load students');
    } finally {
      setL(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const isIdTaken = useMemo(() => {
    if (!form.studentId || form.studentId.trim() === '') return false;
    return students.some(s => s.studentId?.toLowerCase() === form.studentId.trim().toLowerCase());
  }, [form.studentId, students]);

  const autoImplementManualId = () => {
    const baseId = form.studentId.trim();
    if (!baseId) return;

    let candidate = baseId;
    let counter = 1;
    const existingStudentIds = new Set(students.map(s => s.studentId?.toLowerCase()));
    while (existingStudentIds.has(candidate.toLowerCase())) {
      candidate = `${baseId}_${counter}`;
      counter++;
    }
    setForm(prev => ({ ...prev, studentId: candidate }));
    toast.success(`Student ID auto-implemented as: ${candidate}`);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (isIdTaken) {
      toast.error('Student ID is already taken. Please change it or use Auto-Implement.');
      return;
    }
    try {
      await api.post('/faculty/students/register', form);
      toast.success('Student registered successfully!');
      setShowReg(false);
      setForm({ studentId: '', name: '', email: '', password: '', batchNo: '', domain: '' });
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const extension = file.name.split('.').pop().toLowerCase();
    if (extension !== 'xlsx' && extension !== 'csv') {
      toast.error('Only .xlsx and .csv file formats are allowed.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const parsedData = XLSX.utils.sheet_to_json(sheet);
        
        if (!parsedData || parsedData.length === 0) {
          toast.error('The uploaded file contains no data.');
          return;
        }

        // Scan for duplicate Student IDs
        const existingStudentIds = new Set(students.map(s => s.studentId?.toLowerCase()));
        const seenInSheet = new Set();
        const duplicatesFound = [];

        parsedData.forEach((row, index) => {
          const studentId = String(row.StudentID || row.studentId || row.studentid || row['Student ID'] || '').trim();
          const name = row.Name || row.name || row['Full Name'] || row.fullName || 'Unknown';
          
          if (studentId) {
            const lowerId = studentId.toLowerCase();
            const existsInDb = existingStudentIds.has(lowerId);
            const existsInSheet = seenInSheet.has(lowerId);

            if (existsInDb || existsInSheet) {
              duplicatesFound.push({
                row: index + 2,
                studentId,
                name,
                reason: existsInDb ? 'Already exists in database' : 'Duplicate ID within spreadsheet'
              });
            }
            seenInSheet.add(lowerId);
          }
        });

        if (duplicatesFound.length > 0) {
          setDuplicateModal({
            duplicates: duplicatesFound,
            parsedData: parsedData
          });
        } else {
          handleImport(parsedData);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to parse bulk import file.');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const resolveDuplicatesAndImport = () => {
    if (!duplicateModal) return;

    const { parsedData } = duplicateModal;
    const existingStudentIds = new Set(students.map(s => s.studentId?.toLowerCase()));
    
    // Auto-generate unique IDs by appending sequential suffixes
    const resolvedData = parsedData.map(row => {
      const studentIdKey = row.StudentID ? 'StudentID' : row.studentId ? 'studentId' : row.studentid ? 'studentid' : 'Student ID';
      let studentId = String(row[studentIdKey] || '').trim();
      
      if (studentId) {
        const lowerId = studentId.toLowerCase();
        if (existingStudentIds.has(lowerId)) {
          let candidate = studentId;
          let counter = 1;
          while (existingStudentIds.has(candidate.toLowerCase())) {
            candidate = `${studentId}_${counter}`;
            counter++;
          }
          existingStudentIds.add(candidate.toLowerCase());
          return {
            ...row,
            [studentIdKey]: candidate
          };
        } else {
          existingStudentIds.add(lowerId);
        }
      }
      return row;
    });

    setDuplicateModal(null);
    handleImport(resolvedData);
  };

  const handleImport = async (parsedData) => {
    let successCount = 0;
    let failCount = 0;
    const errors = [];

    toast.loading('Importing student records...', { id: 'import' });

    for (let i = 0; i < parsedData.length; i++) {
      const row = parsedData[i];
      const studentId = row.StudentID || row.studentId || row.studentid || row['Student ID'];
      const name = row.Name || row.name || row['Full Name'] || row.fullName;
      const email = row.Email || row.email;
      const password = row.Password || row.password || '123456';
      const batchNo = row.BatchNo || row.batchNo || row.Batch || row.batch;
      const domain = row.Domain || row.domain || row.Stream || row.stream;

      if (!studentId || !name || !email || !batchNo || !domain) {
        failCount++;
        errors.push(`Row ${i + 2}: Missing required fields (StudentID, Name, Email, BatchNo, or Domain).`);
        continue;
      }

      try {
        await api.post('/faculty/students/register', {
          studentId: String(studentId).trim(),
          name: String(name).trim(),
          email: String(email).trim(),
          password: String(password).trim(),
          batchNo: String(batchNo).trim(),
          domain: String(domain).trim(),
        });
        successCount++;
      } catch (err) {
        failCount++;
        errors.push(`Row ${i + 2} (${studentId}): ${err.response?.data?.message || 'Failed'}`);
      }
    }

    if (successCount > 0) {
      toast.success(`Successfully imported ${successCount} students!`, { id: 'import' });
      fetchStudents();
    } else {
      toast.error('Import completed with errors. No students were registered.', { id: 'import' });
    }

    if (errors.length > 0) {
      setImportErrors(errors);
    } else {
      setImportErrors([]);
    }
  };

  const downloadSampleXLSX = () => {
    const wsData = [
      ['StudentID', 'Name', 'Email', 'Password', 'BatchNo', 'Domain'],
      ['STU001', 'John Doe', 'john.doe@ictak.org', 'Pass123', 'Batch 2026-A', 'Full Stack'],
      ['STU002', 'Jane Smith', 'jane.smith@ictak.org', 'Pass123', 'Batch 2026-A', 'Data Science']
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Students Template');
    XLSX.writeFile(wb, 'student_import_template.xlsx');
  };

  const toggleBlock = async (id) => {
    try {
      const { data } = await api.patch(`/faculty/students/${id}/block`);
      toast.success(data.message);
      fetchStudents();
    } catch (err) {
      toast.error('Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure? This will delete the student and ALL their reports. This cannot be undone.')) return;
    try {
      await api.delete(`/faculty/students/${id}`);
      toast.success('Student deleted');
      fetchStudents();
    } catch (err) {
      toast.error('Deletion failed');
    }
  };

  const batches = useMemo(() => {
    const list = students.map(s => s.batchNo).filter(Boolean);
    return [...new Set(list)];
  }, [students]);

  const filtered = students.filter(s => {
    const matchesSearch = 
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase());

    const matchesBatch = selectedBatch === 'ALL' || s.batchNo === selectedBatch;

    return matchesSearch && matchesBatch;
  });

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1>👥 User Management</h1>
            <p>Administer student accounts, access, and professional auditing. {students.length} users registered.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={downloadSampleXLSX} title="Download Sample XLSX Template">
              📥 Sample Sheet
            </button>
            <label className="btn btn-secondary" style={{ margin: 0, display: 'inline-flex', cursor: 'pointer' }} title="Upload XLSX or CSV File">
              📁 Bulk Upload
              <input 
                type="file" 
                accept=".xlsx,.csv" 
                onChange={handleFileUpload} 
                style={{ display: 'none' }} 
              />
            </label>
            <button className="btn btn-primary" onClick={() => setShowReg(!showReg)}>
              {showReg ? '✕ Close Form' : '➕ Register Student'}
            </button>
          </div>
        </div>

        {/* Bulk Import Error Log Container */}
        {importErrors.length > 0 && (
          <div className="card fade-up" style={{ marginBottom: '1.5rem', border: '1.5px solid var(--danger)' }}>
            <div className="card-title" style={{ color: 'var(--danger)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ fontWeight: 700 }}>⚠️ Bulk Registration Issues ({importErrors.length})</span>
              <button className="btn btn-sm btn-secondary" onClick={() => setImportErrors([])}>Dismiss Log</button>
            </div>
            <div style={{ maxHeight: '150px', overflowY: 'auto', fontSize: '0.8rem', background: '#fef2f2', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #fca5a5' }}>
              {importErrors.map((err, idx) => (
                <div key={idx} style={{ color: '#b91c1c', marginBottom: '0.25rem', fontFamily: 'monospace' }}>{err}</div>
              ))}
            </div>
          </div>
        )}

        {showReg && (
          <div className="card fade-up" style={{ marginBottom: '2rem', background: 'var(--ghost)', border: '2px solid var(--primary-light)' }}>
            <div className="card-title">Register New Student Account</div>
            <form onSubmit={handleRegister} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Student ID</label>
                <input 
                  className={`form-input ${isIdTaken ? 'input-error' : ''}`} 
                  placeholder="e.g. ST1001" 
                  value={form.studentId} 
                  onChange={e => setForm({...form, studentId: e.target.value})} 
                  required 
                />
                {isIdTaken && (
                  <div style={{ 
                    fontSize: '0.75rem', 
                    color: 'var(--danger)', 
                    marginTop: '0.35rem', 
                    background: 'var(--danger-dim)', 
                    padding: '0.5rem 0.75rem', 
                    borderRadius: '8px', 
                    border: '1px solid var(--danger)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem'
                  }}>
                    <span style={{ fontWeight: 'bold' }}>⚠️ Student ID is already registered in the system.</span>
                    <span>
                      We recommend changing the ID, or you can{' '}
                      <button 
                        type="button" 
                        onClick={autoImplementManualId}
                        style={{ 
                          background: 'none', 
                          border: 'none', 
                          color: 'var(--primary)', 
                          textDecoration: 'underline', 
                          cursor: 'pointer', 
                          padding: 0, 
                          font: 'inherit',
                          fontWeight: 'bold'
                        }}
                      >
                        Auto-Implement Unique ID
                      </button>
                    </span>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="John Doe" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="student@ictak.org" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="Minimum 6 chars" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required minLength={6} />
              </div>
              <div className="form-group">
                <label className="form-label">Batch No</label>
                <input className="form-input" placeholder="Batch 2024-A" value={form.batchNo} onChange={e => setForm({...form, batchNo: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Domain / Stream</label>
                <input className="form-input" placeholder="Full Stack" value={form.domain} onChange={e => setForm({...form, domain: e.target.value})} required />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Complete Registration</button>
              </div>
            </form>
          </div>
        )}

        <div className="card">
          <div className="filter-bar">
            <input 
              className="form-input" 
              placeholder="🔍 Search students by name, ID or email…" 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              style={{ flex: 1 }}
            />
            {batches.length > 0 && (
              <select 
                className="form-select"
                value={selectedBatch}
                onChange={e => setSelectedBatch(e.target.value)}
                style={{ width: '220px' }}
              >
                <option value="ALL">🌐 All Batches</option>
                {batches.map(b => (
                  <option key={b} value={b}>🎓 {b}</option>
                ))}
              </select>
            )}
          </div>
          
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name / Email</th>
                  <th>Batch / Domain</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s._id} style={{ opacity: s.isBlocked ? 0.6 : 1 }}>
                    <td><code style={{ color: 'var(--primary)', fontWeight: 700 }}>{s.studentId}</code></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.email}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{s.batchNo || '—'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.domain || '—'}</div>
                    </td>
                    <td>
                      <span className={`badge ${s.isBlocked ? 'badge-red' : 'badge-green'}`}>
                        {s.isBlocked ? 'BLOCKED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className={`btn btn-sm ${s.isBlocked ? 'btn-primary' : 'btn-secondary'}`} onClick={() => toggleBlock(s._id)}>
                          {s.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(s._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No students found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Duplicate ID Resolution Modal */}
      {duplicateModal && (
        <div className="modal-overlay" onClick={() => setDuplicateModal(null)}>
          <div className="modal-container" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header" style={{ background: '#fef2f2', borderBottom: '1px solid #fca5a5' }}>
              <div className="modal-header-profile">
                <h2 style={{ color: '#991b1b', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  ⚠️ Duplicate Student IDs Detected
                </h2>
                <p style={{ color: '#7f1d1d', margin: '0.2rem 0 0 0' }}>
                  We found {duplicateModal.duplicates.length} conflicting Student IDs.
                </p>
              </div>
              <button className="btn-close" onClick={() => setDuplicateModal(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: '1.4' }}>
                We detected that these Student IDs are already registered in the system or duplicated in your file. For system integrity, every student must have a unique ID. We recommend modifying the IDs in your spreadsheet to avoid conflicts, or you can request the system to auto-implement unique IDs for you now.
              </p>
              
              <div style={{ maxHeight: '180px', overflowY: 'auto', background: '#f8fafc', border: '1px solid var(--bg-border)', borderRadius: '8px', padding: '0.75rem 1rem', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--bg-border)', textAlign: 'left', fontWeight: 'bold', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.35rem 0' }}>Row</th>
                      <th>Conflicting ID</th>
                      <th>Student Name</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {duplicateModal.duplicates.map((d, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.5rem 0', color: 'var(--text-muted)' }}>{d.row}</td>
                        <td><code style={{ fontWeight: 'bold', color: '#b91c1c' }}>{d.studentId}</code></td>
                        <td>{d.name}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{d.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button 
                  className="btn btn-primary" 
                  onClick={resolveDuplicatesAndImport} 
                  style={{ width: '100%', justifyContent: 'center', padding: '0.85rem' }}
                >
                  ⚙️ Auto-Implement Unique IDs (Append Suffixes)
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => setDuplicateModal(null)} 
                  style={{ width: '100%', justifyContent: 'center', padding: '0.85rem' }}
                >
                  ✕ Change IDs Manually (Cancel Upload)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .table-responsive { overflow-x: auto; margin-top: 1rem; }
        .data-table { width: 100%; border-collapse: collapse; text-align: left; }
        .data-table th { padding: 0.75rem 1rem; border-bottom: 2px solid var(--border); color: var(--text-muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.9rem; vertical-align: middle; }
        .btn-danger { background: var(--danger); border-color: var(--danger); color: white; }
        .btn-danger:hover { background: #b91c1c; }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(8px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          padding: 1.5rem;
          animation: fadeIn 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        .modal-container {
          background: var(--bg-surface);
          border: 1px solid var(--bg-border);
          border-radius: 16px;
          width: 100%;
          max-width: 600px;
          max-height: 92vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
          animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          overflow: hidden;
        }
        .modal-header {
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--bg-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .modal-header-profile h2 {
          font-size: 1.25rem;
          font-weight: 800;
        }
        .modal-header-profile p {
          font-size: 0.8rem;
          margin-top: 0.2rem;
        }
        .btn-close {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 1.2rem;
          cursor: pointer;
          padding: 0.5rem;
          transition: color var(--transition);
        }
        .btn-close:hover {
          color: var(--danger);
        }
        .modal-body {
          padding: 1.5rem;
          overflow-y: auto;
          flex: 1;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
