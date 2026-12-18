import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

const DEFAULT_SUBJECTS = ['DBMS', 'Python Programming', 'Data Structures', 'Web Technology']
const DEFAULT_SEMESTERS = [1, 2, 3, 4, 5, 6]

export function useFacultyOptions() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const [subjects, setSubjects] = useState(user?.subjects?.length ? user.subjects : DEFAULT_SUBJECTS)
  const [semesters, setSemesters] = useState(user?.semesters?.length ? user.semesters : DEFAULT_SEMESTERS)
  const [loading, setLoading] = useState(true)

  const [tick, setTick] = useState(0)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await fetch('/api/faculty/assigned-subjects', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await res.json()
        if (res.ok && mounted) {
          if (data.subjects?.length) setSubjects(data.subjects)
          if (data.semesters?.length) setSemesters(data.semesters)
        }
      } catch {
        /* use defaults */
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [token, tick])

  const refresh = () => setTick(t => t + 1)

  return { subjects, semesters, loading, token, refresh }
}
