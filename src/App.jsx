import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from './shared/layout/AppShell.jsx';
import { RequireAuth, RequirePermission } from './shared/RequireAuth.jsx';
import { useAuth } from './shared/auth.jsx';
import { LoginPage, ForgotPasswordPage, ProfilePage } from './shared/pages/AuthPages.jsx';
import { NotFoundPage } from './shared/pages/NotFound.jsx';
import { UserDetailPage, UserFormPage, RolePage } from './shared/pages/UsersAndRoles.jsx';
import { EmployeeDetailPage, EmployeeFormPage } from './shared/pages/Employees.jsx';
import { CandidatesPage, CandidateDetailPage } from './shared/records/Candidates.jsx';
import { SubmissionsPage, SubmissionDetailPage } from './shared/records/Submissions.jsx';
import { EmploymentsPage, EmploymentDetailPage } from './shared/records/Employments.jsx';
import { ActivityPage } from './shared/records/Activity.jsx';
import { config } from './config.js';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { EmployeesPage, UsersPage, RolesPage, AgencyProfilePage } from './pages/TeamPages.jsx';
import { CandidateFormPage } from './ops/CandidateForm.jsx';
import { SendCvsPage } from './ops/SendCvsPage.jsx';
import { HiringPage } from './ops/HiringPage.jsx';
import { TrackPage } from './pages/TrackPage.jsx';

const gated = (permission, element) => <RequirePermission permission={permission}>{element}</RequirePermission>;

function Home() {
  const { can } = useAuth();
  if (can('agency.dashboard.view')) return <OverviewPage />;
  const first = config.nav.flatMap((g) => g.items).find((i) => i.to !== '/' && (!i.permission || can(i.permission)));
  return <Navigate to={first?.to ?? '/profile'} replace />;
}

/** Candidates belong to supply agencies; receiving agencies see them through the CVs sent to them. */
function SupplyOnly({ children }) {
  const { user } = useAuth();
  return user.agency?.type === 'SUPPLY' ? children : <Navigate to="/submissions" replace />;
}

function DemandOnly({ children }) {
  const { user } = useAuth();
  return user.agency?.type === 'DEMAND' ? children : <Navigate to="/submissions" replace />;
}

const EmployeeDetail = () => {
  const { can } = useAuth();
  return <EmployeeDetailPage basePath="/employees" backTo="/employees" backLabel="App employees" editPath={(id) => `/employees/${id}/edit`} canManage={can('agency.employees.manage')} />;
};
const EmployeeForm = () => <EmployeeFormPage basePath="/employees" findPath={(id) => `/employees/${id}`} backTo="/employees" backLabel="App employees" detailPath={(id) => `/employees/${id}`} />;
const UserDetail = () => <UserDetailPage basePath="/users" rolesPath="/roles" backTo="/users" backLabel="Dashboard users" editPath={(id) => `/users/${id}/edit`} />;
const UserForm = () => <UserFormPage basePath="/users" rolesPath="/roles" backTo="/users" backLabel="Dashboard users" noun="user" detailPath={(id) => `/users/${id}`} />;
const AgencyRole = () => <RolePage basePath="/roles" backTo="/roles" usersPath="/users" userLink={(u) => `/users/${u.id}`} />;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      {/* Public: the worker and the sponsor track progress without signing in. */}
      <Route path="/track" element={<TrackPage />} />
      <Route path="/track/:token" element={<TrackPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="reports" element={gated('agency.reports.view', <ReportsPage />)} />

        <Route path="candidates" element={gated('agency.records.view', <SupplyOnly><CandidatesPage /></SupplyOnly>)} />
        <Route path="candidates/new" element={gated('agency.ops.candidates', <SupplyOnly><CandidateFormPage /></SupplyOnly>)} />
        <Route path="candidates/:id" element={gated('agency.records.view', <SupplyOnly><CandidateDetailPage /></SupplyOnly>)} />
        <Route path="candidates/:id/edit" element={gated('agency.ops.candidates', <SupplyOnly><CandidateFormPage /></SupplyOnly>)} />
        <Route path="submissions/new" element={gated('agency.ops.submissions', <SupplyOnly><SendCvsPage /></SupplyOnly>)} />
        <Route path="hiring" element={gated('agency.records.view', <DemandOnly><HiringPage /></DemandOnly>)} />
        <Route path="submissions" element={gated('agency.records.view', <SubmissionsPage />)} />
        <Route path="submissions/:id" element={gated('agency.records.view', <SubmissionDetailPage />)} />
        <Route path="employments" element={gated('agency.records.view', <EmploymentsPage />)} />
        <Route path="employments/:id" element={gated('agency.records.view', <EmploymentDetailPage />)} />
        <Route path="activity" element={gated('agency.records.view', <ActivityPage />)} />

        <Route path="employees" element={gated('agency.employees.view', <EmployeesPage />)} />
        <Route path="employees/new" element={gated('agency.employees.manage', <EmployeeForm />)} />
        <Route path="employees/:employeeId" element={gated('agency.employees.view', <EmployeeDetail />)} />
        <Route path="employees/:employeeId/edit" element={gated('agency.employees.manage', <EmployeeForm />)} />
        <Route path="users" element={gated('agency.dashboard_users.manage', <UsersPage />)} />
        <Route path="users/new" element={gated('agency.dashboard_users.manage', <UserForm />)} />
        <Route path="users/:userId" element={gated('agency.dashboard_users.manage', <UserDetail />)} />
        <Route path="users/:userId/edit" element={gated('agency.dashboard_users.manage', <UserForm />)} />
        <Route path="roles" element={gated('agency.roles.manage', <RolesPage />)} />
        <Route path="roles/new" element={gated('agency.roles.manage', <AgencyRole />)} />
        <Route path="roles/:roleId" element={gated('agency.roles.manage', <AgencyRole />)} />
        <Route path="agency" element={gated('agency.profile.view', <AgencyProfilePage />)} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
