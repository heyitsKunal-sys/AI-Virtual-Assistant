import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import axios from 'axios'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Builder from './pages/Builder'
import Billing from './pages/Billing'
import { Toaster } from 'react-hot-toast'

// Environment detection
const isDev = import.meta.env.DEV

// Main backend URL
export const ServerUrl =
  import.meta.env.VITE_SERVER_URL ||
  (isDev
    ? "http://localhost:8000"
    : "https://ai-virtual-assistant-backend-mqd6.onrender.com")

// Frontend URL
export const CLIENT_URL =
  import.meta.env.VITE_CLIENT_URL ||
  (isDev
    ? "http://localhost:5173"
    : "https://ai-virtual-assistant-ukw3.onrender.com")

// Assistant backend URL
export const AssistantServiceUrl =
  import.meta.env.VITE_ASSISTANT_SERVICE_URL || ServerUrl

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await axios.get(
          ServerUrl + "/api/user/current-user",
          { withCredentials: true }
        )

        setUser(res.data)

      } catch (error) {
        if (error?.response?.status !== 401) {
          console.error(error)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchMe()
  }, [])

  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        <Route
          path="/login"
          element={<Login setUser={setUser} />}
        />

        <Route
          path="/*"
          element={
            <ProtectedRoute user={user} loading={loading}>

              <Navbar setUser={setUser} user={user} />

              <Routes>
                <Route
                  path="/"
                  element={<Home user={user} setUser={setUser} />}
                />

                <Route
                  path="/builder"
                  element={<Builder user={user} setUser={setUser} />}
                />

                <Route
                  path="/billing"
                  element={<Billing user={user} setUser={setUser} />}
                />

                <Route
                  path="*"
                  element={<Navigate to="/" replace />}
                />
              </Routes>

            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  )
}

export default App