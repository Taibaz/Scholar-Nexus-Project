

import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function Subjects() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  const [subjects, setSubjects] = useState([])

  const [form, setForm] = useState({
    subject_name: '',
    subject_code: '',
    semester: 1,
    credits: 4,
    type: 'Theory',
    academic_year: '2025-26'
  })

  const loadSubjects = async () => {

    try {

      const res = await fetch(
        '/api/admin/subjects',
        { headers: authHeaders }
      )

      const data = await res.json()

      setSubjects(data)

    } catch (err) {

      console.log(err)
    }
  }

  useEffect(() => {

    loadSubjects()

  }, [])

  const handleSubmit = async () => {

    try {

      await fetch(
        '/api/admin/subjects',
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(form)
        }
      )

      setForm({
        subject_name: '',
        subject_code: '',
        semester: 1,
        credits: 4,
        type: 'Theory',
        academic_year: '2025-26'
      })

      loadSubjects()

    } catch (err) {

      console.log(err)
    }
  }

  const handleDelete = async (id) => {

    try {

      await fetch(
        `/api/admin/subjects/${id}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      )

      loadSubjects()

    } catch (err) {

      console.log(err)
    }
  }

  return (

    <div
      style={{
        display: 'grid',
        gap: 20
      }}
    >

      {/* TOP FORM */}

      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: 20
        }}
      >

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 12
          }}
        >

          <div>

            <h2
              style={{
                color: 'var(--text)',
                fontSize: 24,
                fontWeight: 900,
                fontFamily: 'Outfit'
              }}
            >
              📘 Subject Management
            </h2>

            <p
              style={{
                color: 'var(--text3)',
                fontSize: 13,
                marginTop: 4
              }}
            >
              Manage semester-wise subjects
            </p>

          </div>

        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit,minmax(220px,1fr))',
            gap: 12
          }}
        >

          <input
            className="input"
            placeholder="Subject Name"
            value={form.subject_name}
            onChange={(e) =>
              setForm({
                ...form,
                subject_name: e.target.value
              })
            }
          />

          <input
            className="input"
            placeholder="Subject Code"
            value={form.subject_code}
            onChange={(e) =>
              setForm({
                ...form,
                subject_code: e.target.value
              })
            }
          />

          <select
            className="input"
            value={form.semester}
            onChange={(e) =>
              setForm({
                ...form,
                semester: e.target.value
              })
            }
          >

            {[1,2,3,4,5,6].map((sem) => (

              <option
                key={sem}
                value={sem}
              >
                Semester {sem}
              </option>

            ))}

          </select>

          <input
            className="input"
            type="number"
            placeholder="Credits"
            value={form.credits}
            onChange={(e) =>
              setForm({
                ...form,
                credits: e.target.value
              })
            }
          />

          <select
            className="input"
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value
              })
            }
          >

            <option value="Theory">
              Theory
            </option>

            <option value="Lab">
              Lab
            </option>

          </select>

          <input
            className="input"
            placeholder="Academic Year"
            value={form.academic_year}
            onChange={(e) =>
              setForm({
                ...form,
                academic_year: e.target.value
              })
            }
          />

        </div>

        <button
          onClick={handleSubmit}
          style={{
            marginTop: 18,
            padding: '12px 18px',
            borderRadius: 12,
            border: 'none',
            background:
              'linear-gradient(135deg,#F59E0B,#F43F5E)',
            color: '#fff',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          + Add Subject
        </button>

      </div>

      {/* SUBJECT TABLE */}

      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          overflow: 'hidden'
        }}
      >

        <div
          style={{
            padding: 18,
            borderBottom:
              '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >

          <h3
            style={{
              color: 'var(--text)',
              fontSize: 18,
              fontWeight: 800
            }}
          >
            All Subjects
          </h3>

          <span className="chip chip-blue">
            {subjects.length} Subjects
          </span>

        </div>

        <div
          style={{
            overflowX: 'auto'
          }}
        >

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse'
            }}
          >

            <thead>

              <tr
                style={{
                  background:
                    'rgba(255,255,255,0.03)'
                }}
              >

                {[
                  'Code',
                  'Subject',
                  'Semester',
                  'Credits',
                  'Type',
                  'Actions'
                ].map((head) => (

                  <th
                    key={head}
                    style={{
                      padding: 16,
                      textAlign: 'left',
                      color: 'var(--text3)',
                      fontSize: 13,
                      fontWeight: 700
                    }}
                  >
                    {head}
                  </th>

                ))}

              </tr>

            </thead>

            <tbody>

              {subjects.map((subject) => (

                <tr
                  key={subject._id}
                  style={{
                    borderTop:
                      '1px solid var(--border)'
                  }}
                >

                  <td
                    style={{
                      padding: 16,
                      color: '#F59E0B',
                      fontWeight: 700
                    }}
                  >
                    {subject.subject_code}
                  </td>

                  <td
                    style={{
                      padding: 16,
                      color: 'var(--text)',
                      fontWeight: 700
                    }}
                  >
                    {subject.subject_name}
                  </td>

                  <td
                    style={{
                      padding: 16,
                      color: 'var(--text2)'
                    }}
                  >
                    Sem {subject.semester}
                  </td>

                  <td
                    style={{
                      padding: 16,
                      color: 'var(--text2)'
                    }}
                  >
                    {subject.credits}
                  </td>

                  <td
                    style={{
                      padding: 16
                    }}
                  >

                    <span
                      className={
                        subject.type === 'Lab'
                        ? 'chip chip-blue'
                        : 'chip chip-amber'
                      }
                    >
                      {subject.type}
                    </span>

                  </td>

                  <td
                    style={{
                      padding: 16
                    }}
                  >

                    <button
                      onClick={() =>
                        handleDelete(subject._id)
                      }
                      style={{
                        padding: '8px 12px',
                        borderRadius: 10,
                        border:
                          '1px solid rgba(244,63,94,0.25)',
                        background:
                          'rgba(244,63,94,0.12)',
                        color: '#F43F5E',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Delete
                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  )
}