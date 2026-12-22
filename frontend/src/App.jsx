import { Routes, Route } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/common/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import RoleSelectionPage from './pages/RoleSelectionPage'
import DashboardPage from './pages/DashboardPage'
import GenerateDesignPage from './pages/GenerateDesignPage'
import DesignPreviewPage from './pages/DesignPreviewPage'
import ProductSelectionPage from './pages/ProductSelectionPage'
import RegionMappingPage from './pages/RegionMappingPage'
import ProductVisualizationPage from './pages/ProductVisualizationPage'
import DesignAnalysisPage from './pages/DesignAnalysisPage'
import DesignEditorPage from './pages/DesignEditorPage'
import MyDesignsPage from './pages/MyDesignsPage'
import ProductionToolsPage from './pages/ProductionToolsPage'
import AIAssistantPage from './pages/AIAssistantPage'
import CommunityPage from './pages/CommunityPage'
import ProfileSettingsPage from './pages/ProfileSettingsPage'
import AdminPage from './pages/AdminPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>

        <Route element={<ProtectedRoute requireRoleSelected={false} />}>
          <Route element={<PublicLayout />}>
            <Route path="/role" element={<RoleSelectionPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/generate" element={<GenerateDesignPage />} />
            <Route path="/preview" element={<DesignPreviewPage />} />
            <Route path="/variations" element={<DesignPreviewPage />} />
            <Route path="/product" element={<ProductSelectionPage />} />
            <Route path="/region" element={<RegionMappingPage />} />
            <Route path="/visualize" element={<ProductVisualizationPage />} />
            <Route path="/designs" element={<MyDesignsPage />} />
            <Route path="/assistant" element={<AIAssistantPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/profile" element={<ProfileSettingsPage />} />

            <Route element={<ProtectedRoute allowedRoles={['designer', 'admin']} />}>
              <Route path="/analysis" element={<DesignAnalysisPage />} />
              <Route path="/editor" element={<DesignEditorPage />} />
              <Route path="/production" element={<ProductionToolsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
  )
}
