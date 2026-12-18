import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to={`/${role}/login`} />
  if (user.role !== role) return <Navigate to={`/${role}/login`} />
  return children
}