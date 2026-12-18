import { createContext, useContext, useState } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token')
    if (!token) return null
    return {
      token,
      role:      localStorage.getItem('role'),
      name:      localStorage.getItem('name'),
      semester:  localStorage.getItem('semester'),
      usn:       localStorage.getItem('usn'),
      id:        localStorage.getItem('id'),
      subjects:  JSON.parse(localStorage.getItem('subjects')  || '[]'),
      semesters: JSON.parse(localStorage.getItem('semesters') || '[]'),
    }
  })

  const login = (data) => {
    localStorage.setItem('token',     data.token)
    localStorage.setItem('role',      data.role)
    localStorage.setItem('name',      data.name)
    localStorage.setItem('semester',  data.semester || '')
    localStorage.setItem('usn',       data.usn || '')
    localStorage.setItem('id',        data.id || '')
    localStorage.setItem('subjects',  JSON.stringify(data.subjects  || []))
    localStorage.setItem('semesters', JSON.stringify(data.semesters || []))
    setUser(data)
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)