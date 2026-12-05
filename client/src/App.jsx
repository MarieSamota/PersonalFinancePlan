import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import PrivateRoute from './components/PrivateRoute.jsx'
import Home from './pages/Home.jsx'
import Catalog from './pages/Catalog.jsx'
import TransactionPage from './pages/TransactionPage.jsx'
import About from './pages/About.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NotFound from './pages/NotFound.jsx'
import { getAuth, saveAuth, clearAuth } from './auth.js'

function App() {
  const [user, setUser] = useState(getAuth)

  function login(id) {
    saveAuth(id)
    setUser(id)
  }

  function logout() {
    clearAuth()
    setUser(null)
  }

  return (
    <Routes>
      <Route path="/" element={<Layout user={user} onLogout={logout} />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login onLogin={login} />} />
        <Route element={<PrivateRoute isAuth={user !== null} />}>
          <Route path="catalog" element={<Catalog />} />
          <Route path="catalog/:id" element={<TransactionPage />} />
          <Route path="dashboard" element={<Dashboard user={user} />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
