import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/layout/Layout'
import Login from './pages/auth/Login'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import Dashboard from './pages/dashboard/Dashboard'
import UsersPage from './pages/users/Users'
import UserCreate from './pages/users/UserCreate'
import UserEdit from './pages/users/UserEdit'
import PoliciesPage from './pages/policies/Policies'
import PolicyCreate from './pages/policies/PolicyCreate'
import PolicyEdit from './pages/policies/PolicyEdit'
import CarriersPage from './pages/carriers/Carriers'
import CarrierCreate from './pages/carriers/CarrierCreate'
import CarrierEdit from './pages/carriers/CarrierEdit'
import ClaimTypesPage from './pages/claim-types/ClaimTypes'
import ClaimTypeCreate from './pages/claim-types/ClaimTypeCreate'
import ClaimTypeEdit from './pages/claim-types/ClaimTypeEdit'
import ClaimsPage from './pages/claims/Claims'
import ClaimCreate from './pages/claims/ClaimCreate'
import ClaimEdit from './pages/claims/ClaimEdit'
import AgentsPage from './pages/agents/Agents'
import AgentDetail from './pages/agents/AgentDetail'
import Profile from './pages/profile/Profile'

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="users/create" element={<UserCreate />} />
                <Route path="users/:id/edit" element={<UserEdit />} />
                <Route path="policies" element={<PoliciesPage />} />
                <Route path="policies/create" element={<PolicyCreate />} />
                <Route path="policies/:id/edit" element={<PolicyEdit />} />
                <Route path="carriers" element={<CarriersPage />} />
                <Route path="carriers/create" element={<CarrierCreate />} />
                <Route path="carriers/:id/edit" element={<CarrierEdit />} />
                <Route path="claim-types" element={<ClaimTypesPage />} />
                <Route path="claim-types/create" element={<ClaimTypeCreate />} />
                <Route path="claim-types/:id/edit" element={<ClaimTypeEdit />} />
                <Route path="claims" element={<ClaimsPage />} />
                <Route path="claims/create" element={<ClaimCreate />} />
                <Route path="claims/:id/edit" element={<ClaimEdit />} />
                <Route path="agents" element={<AgentsPage />} />
                <Route path="agents/:name" element={<AgentDetail />} />
                <Route path="profile" element={<Profile />} />
              </Route>
              {/* Wildcard inside ProtectedRoute: unauthenticated users hit the auth check first */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
