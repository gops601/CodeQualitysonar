import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { ProgressProvider } from './context/ProgressContext';
import GlobalStatusHeader from './components/GlobalStatusHeader';
import Landing           from './pages/Landing';
import Login             from './pages/Login';
import Register          from './pages/Register';
import SubmissionForm    from './pages/SubmissionForm';
import StudentDashboard  from './pages/student/StudentDashboard';
import ProjectReport     from './pages/student/ProjectReport';
import ReportHistory     from './pages/student/ReportHistory';
import FacultyDashboard  from './pages/faculty/FacultyDashboard';
import StudentList       from './pages/faculty/StudentList';
import StudentReportDetail from './pages/faculty/StudentReportDetail';
import FacultyReportView  from './pages/faculty/FacultyReportView';
import ChangePassword     from './pages/faculty/ChangePassword';
import ManageFaculty      from './pages/faculty/ManageFaculty';
import FacultyReports     from './pages/faculty/FacultyReports';
import LmsIntegration    from './pages/faculty/LmsIntegration';
import LmsMockLogin      from './pages/LmsMockLogin';
import SystemDocumentation from './pages/faculty/SystemDocumentation';
import SonarConfig       from './pages/faculty/SonarConfig';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <ProgressProvider>
      <GlobalStatusHeader />
      <Routes>
        <Route path="/"        element={<Landing />} />
        <Route path="/login"   element={<Login />} />


        <Route path="/submit"  element={<ProtectedRoute role="student"><SubmissionForm /></ProtectedRoute>} />
        <Route path="/student/dashboard"   element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/student/reports"     element={<ProtectedRoute role="student"><ReportHistory /></ProtectedRoute>} />
        <Route path="/student/reports/:id" element={<ProtectedRoute role="student"><ProjectReport /></ProtectedRoute>} />

        <Route path="/faculty/dashboard"   element={<ProtectedRoute role="faculty"><FacultyDashboard /></ProtectedRoute>} />
        <Route path="/faculty/students"    element={<ProtectedRoute role="admin"><StudentList /></ProtectedRoute>} />
        <Route path="/faculty/reports"     element={<ProtectedRoute role="faculty"><FacultyReports /></ProtectedRoute>} />
        <Route path="/faculty/manage-faculty" element={<ProtectedRoute role="admin"><ManageFaculty /></ProtectedRoute>} />
        <Route path="/faculty/lms-integration" element={<ProtectedRoute role="admin"><LmsIntegration /></ProtectedRoute>} />
        <Route path="/faculty/system-documentation" element={<ProtectedRoute role="admin"><SystemDocumentation /></ProtectedRoute>} />
        <Route path="/faculty/sonar-config" element={<ProtectedRoute role="admin"><SonarConfig /></ProtectedRoute>} />
        <Route path="/lms-mock-login" element={<LmsMockLogin />} />
        <Route path="/faculty/change-password" element={<ProtectedRoute role="faculty"><ChangePassword /></ProtectedRoute>} />
        <Route path="/faculty/students/:studentId" element={<ProtectedRoute role="faculty"><StudentReportDetail /></ProtectedRoute>} />
        <Route path="/faculty/reports/:id"         element={<ProtectedRoute role="faculty"><FacultyReportView /></ProtectedRoute>} />
      </Routes>
    </ProgressProvider>
  );
}
