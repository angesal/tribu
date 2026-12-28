import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/session'
import { Spinner } from './components/ui'
import Login from './screens/Login'
import Hoy from './screens/Hoy'
import Caja from './screens/Caja'
import Ninos from './screens/Ninos'
import PerfilNino from './screens/PerfilNino'
import Blog from './screens/Blog'
import Documentos from './screens/Documentos'
import Ajustes from './screens/Ajustes'
import Cuenta from './screens/Cuenta'
import Suscripcion from './screens/Suscripcion'

export default function App() {
  const { loading, session, isAdmin } = useSession()

  if (loading) {
    return <div className="app"><Spinner /></div>
  }

  if (!session) return <Login />

  return (
    <Routes>
      <Route path="/" element={<Hoy />} />
      <Route path="/nino/:id" element={<PerfilNino />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/documentos" element={<Documentos />} />
      <Route path="/suscripcion" element={<Suscripcion />} />
      {isAdmin ? (
        <>
          <Route path="/caja" element={<Caja />} />
          <Route path="/ninos" element={<Ninos />} />
          <Route path="/ajustes" element={<Ajustes />} />
        </>
      ) : (
        <Route path="/cuenta" element={<Cuenta />} />
      )}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
