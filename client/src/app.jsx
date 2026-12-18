

import { Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import StudentLogin from './pages/auth/StudentLogin'
import StudentRegister from './pages/auth/StudentRegister'
import FacultyLogin from './pages/auth/FacultyLogin'
import AdminLogin from './pages/auth/AdminLogin'
import StudentDashboard from './pages/student/Dashboard'
import FacultyDashboard from './pages/faculty/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import AdminDashboard from './pages/admin/Dashboard'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/student/login" element={<StudentLogin />} />
      <Route path="/student/register" element={<StudentRegister />} />
      <Route path="/faculty/login" element={<FacultyLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/student/dashboard" element={
        <ProtectedRoute role="student">
          <StudentDashboard />
        </ProtectedRoute>
      } />
      <Route path="/faculty/dashboard" element={
        <ProtectedRoute role="faculty">
          <FacultyDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/dashboard" element={
  <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
} />
    </Routes>

    
  )
}

export default App


