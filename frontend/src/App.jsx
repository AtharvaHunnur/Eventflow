import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import OrganizationLayout from './layouts/OrganizationLayout';
import AdminLayout from './layouts/AdminLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import EventListPage from './pages/EventListPage';
import CreateEventPage from './pages/CreateEventPage';
import EditEventPage from './pages/EditEventPage';
import EventDetailPage from './pages/EventDetailPage';
import LandingPageBuilderPage from './pages/LandingPageBuilderPage';
import FormBuilderPage from './pages/FormBuilderPage';
import TicketManagementPage from './pages/TicketManagementPage';
import ParticipantsPage from './pages/ParticipantsPage';
import EventAnalyticsPage from './pages/EventAnalyticsPage';
import PublicEventPage from './pages/PublicEventPage';
import RegistrationConfirmationPage from './pages/RegistrationConfirmationPage';
import VerifyRegistrationPage from './pages/VerifyRegistrationPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminOrganizationsPage from './pages/AdminOrganizationsPage';
import AdminEventsPage from './pages/AdminEventsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
            </Route>

            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route
              path="/event/:slug/confirmation/:verificationToken"
              element={<RegistrationConfirmationPage />}
            />
            <Route path="/verify/:verificationToken" element={<VerifyRegistrationPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route element={<ProtectedRoute allowedRoles={['organization']} />}>
              <Route element={<OrganizationLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/events" element={<EventListPage />} />
                <Route path="/events/create" element={<CreateEventPage />} />
                <Route path="/events/:id" element={<EventDetailPage />} />
                <Route path="/events/:id/builder" element={<LandingPageBuilderPage />} />
                <Route path="/events/:id/form-builder" element={<FormBuilderPage />} />
                <Route path="/events/:id/tickets" element={<TicketManagementPage />} />
                <Route path="/events/:id/participants" element={<ParticipantsPage />} />
                <Route path="/events/:id/analytics" element={<EventAnalyticsPage />} />
                <Route path="/events/:id/edit" element={<EditEventPage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/organizations" element={<AdminOrganizationsPage />} />
                <Route path="/admin/events" element={<AdminEventsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
