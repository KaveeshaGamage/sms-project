// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Register from "./pages/login"; 
import ForgotPassword from "./pages/forgetPassword";
import Dashboard from "./pages/dashboard";
import Students from "./pages/Students";
import EditStudentWizard from './pages/EditStudentWizard';
import ViewStudentPage from './pages/ViewStudentPage';
import AddStudentWizard from "./pages/AddStudentPage";
import Courses from './pages/Courses';
import AddCourse from './pages/AddCourse';
import ViewCourse from './pages/ViewCourse';
import EditCourse from './pages/EditCourse';
// Import the NEW version with a different name
import StudentCourseHistory from './pages/StudentCourseHistory'; // Make sure this file exists
import AdminProfile from "./pages/AdminProfile";
import AuditLogs from "./pages/AuditLogs";
import HelpSupport from "./pages/HelpSupport";
import ResetPassword from './pages/ResetPassword';
import './app.css';
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/add-student" element={<AddStudentWizard />} />
        <Route path="/edit-student/:id" element={<EditStudentWizard />} />
        <Route path="/student/:id" element={<ViewStudentPage />} />
        <Route path="/student/:id/history" element={<StudentCourseHistory />} /> {/* Updated route */}
        <Route path="/courses" element={<Courses />} />
        <Route path="/add-course" element={<AddCourse />} />
        <Route path="/course/:id" element={<ViewCourse />} />
        <Route path="/edit-course/:id" element={<EditCourse />} />
       <Route path="/admin-profile" element={<AdminProfile />} />
       <Route path="/audit-logs" element={<AuditLogs />} />
       <Route path="/help-support" element={<HelpSupport />} /> 
        <Route path="*" element={<h2>Page Not Found</h2>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;