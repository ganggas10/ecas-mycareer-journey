import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AdminRoute } from "@/routes/AdminRoute";
import { CompanyRoute } from "@/routes/CompanyRoute";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

const HomePage = lazy(() => import("@/pages/public/HomePage"));
const AboutPage = lazy(() => import("@/pages/public/AboutPage"));
const FeaturesPage = lazy(() => import("@/pages/public/FeaturesPage"));
const PricingPage = lazy(() => import("@/pages/public/PricingPage"));
const ContactPage = lazy(() => import("@/pages/public/ContactPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));
const AuthCallbackPage = lazy(() => import("@/pages/auth/AuthCallbackPage"));
const OnboardingPage = lazy(() => import("@/pages/onboarding/OnboardingPage"));
const AssessmentListPage = lazy(() => import("@/pages/assessment/AssessmentListPage"));
const AssessmentDetailPage = lazy(() => import("@/pages/assessment/AssessmentDetailPage"));
const AssessmentResultPage = lazy(() => import("@/pages/assessment/AssessmentResultPage"));
const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const ProfilePage = lazy(() => import("@/pages/dashboard/ProfilePage"));
const SettingsPage = lazy(() => import("@/pages/dashboard/SettingsPage"));
const RoadmapPage = lazy(() => import("@/pages/roadmap/RoadmapPage"));
const CareerCenterPage = lazy(() => import("@/pages/career/CareerCenterPage"));
const CommunityPage = lazy(() => import("@/pages/community/CommunityPage"));
const CourseListPage = lazy(() => import("@/pages/learning/CourseListPage"));
const MyLearningPage = lazy(() => import("@/pages/learning/MyLearningPage"));
const CourseDetailPage = lazy(() => import("@/pages/learning/CourseDetailPage"));
const LessonPage = lazy(() => import("@/pages/learning/LessonPage"));
const ProjectListPage = lazy(() => import("@/pages/projects/ProjectListPage"));
const ProjectDetailPage = lazy(() => import("@/pages/projects/ProjectDetailPage"));
const ProjectSubmissionPage = lazy(() => import("@/pages/projects/ProjectSubmissionPage"));
const PortfolioEditorPage = lazy(() => import("@/pages/portfolio/PortfolioEditorPage"));
const PublicPortfolioPage = lazy(() => import("@/pages/portfolio/PublicPortfolioPage"));
const PublicVerifyCertificatePage = lazy(
  () => import("@/pages/public/PublicVerifyCertificatePage"),
);
const PublicResumePage = lazy(() => import("@/pages/public/PublicResumePage"));
const ResumeBuilderPage = lazy(() => import("@/pages/resume/ResumeBuilderPage"));
const CareerCalendarPage = lazy(() => import("@/pages/calendar/CareerCalendarPage"));
const AdminSecuritySupportPage = lazy(() => import("@/pages/admin/AdminSecuritySupportPage"));
const MessagesPage = lazy(() => import("@/pages/messages/MessagesPage"));
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminCoursesPage = lazy(() => import("@/pages/admin/AdminCoursesPage"));
const AdminAssessmentsPage = lazy(() => import("@/pages/admin/AdminAssessmentsPage"));
const AdminProjectsPage = lazy(() => import("@/pages/admin/AdminProjectsPage"));
const AdminRewardsPage = lazy(() => import("@/pages/admin/AdminRewardsPage"));
const AdminWithdrawalsPage = lazy(() => import("@/pages/admin/AdminWithdrawalsPage"));
const AdminRewardSettingsPage = lazy(() => import("@/pages/admin/AdminRewardSettingsPage"));
const AdminRewardReportsPage = lazy(() => import("@/pages/admin/AdminRewardReportsPage"));
const AdminCompaniesPage = lazy(() => import("@/pages/admin/AdminCompaniesPage"));
const AdminJobsPage = lazy(() => import("@/pages/admin/AdminJobsPage"));
const AdminCareerRoadmapPage = lazy(() => import("@/pages/admin/AdminCareerRoadmapPage"));
const AdminCommunityContentPage = lazy(() => import("@/pages/admin/AdminCommunityContentPage"));
const AdminSeasonalEffectsPage = lazy(() => import("@/pages/admin/AdminSeasonalEffectsPage"));
const CompanyRegisterPage = lazy(() => import("@/pages/company/CompanyRegisterPage"));
const CompanyDashboardPage = lazy(() => import("@/pages/company/CompanyDashboardPage"));
const CompanyProfilePage = lazy(() => import("@/pages/company/CompanyProfilePage"));
const CompanyJobsPage = lazy(() => import("@/pages/company/CompanyJobsPage"));
const CompanyApplicantsPage = lazy(() => import("@/pages/company/CompanyApplicantsPage"));
const CompanyInterviewsPage = lazy(() => import("@/pages/company/CompanyInterviewsPage"));
const CompanyTalentsPage = lazy(() => import("@/pages/company/CompanyTalentsPage"));
const CompanyProjectsPage = lazy(() => import("@/pages/company/CompanyProjectsPage"));
const XpCenterPage = lazy(() => import("@/pages/rewards/XpCenterPage"));
const RewardsDashboardPage = lazy(() => import("@/pages/rewards/RewardsDashboardPage"));
const ExchangeXpPage = lazy(() => import("@/pages/rewards/ExchangeXpPage"));
const WithdrawRewardPage = lazy(() => import("@/pages/rewards/WithdrawRewardPage"));
const RewardTransactionsPage = lazy(() => import("@/pages/rewards/RewardTransactionsPage"));

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        {/* PUBLIC ROUTES */}
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/portfolio/:username" element={<PublicPortfolioPage />} />
          <Route path="/verify" element={<PublicVerifyCertificatePage />} />
          <Route path="/verify/:code" element={<PublicVerifyCertificatePage />} />
          <Route path="/cv/:token" element={<PublicResumePage />} />
        </Route>

        {/* AUTH ROUTES */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
        </Route>

        {/* ONBOARDING & COMPANY REGISTRATION */}
        <Route element={<ProtectedRoute requireOnboarding={false} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route element={<DashboardLayout />}>
            <Route path="/company/register" element={<CompanyRegisterPage />} />
          </Route>
        </Route>

        {/* PROTECTED USER DASHBOARD ROUTES */}
        <Route element={<ProtectedRoute requireOnboarding={true} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/dashboard/profile" element={<ProfilePage />} />
            <Route path="/dashboard/settings" element={<SettingsPage />} />
            <Route path="/dashboard/assessment" element={<AssessmentListPage />} />
            <Route path="/dashboard/assessment/:assessmentId" element={<AssessmentDetailPage />} />
            <Route
              path="/dashboard/assessment/result/:attemptId"
              element={<AssessmentResultPage />}
            />
            <Route path="/dashboard/roadmap" element={<RoadmapPage />} />
            <Route path="/dashboard/learning" element={<CourseListPage />} />
            <Route path="/dashboard/learning/my" element={<MyLearningPage />} />
            <Route path="/dashboard/courses/:courseId" element={<CourseDetailPage />} />
            <Route path="/dashboard/lessons/:lessonId" element={<LessonPage />} />
            <Route path="/dashboard/projects" element={<ProjectListPage />} />
            <Route path="/dashboard/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/dashboard/projects/:projectId/submit" element={<ProjectSubmissionPage />} />
            <Route path="/dashboard/portfolio" element={<PortfolioEditorPage />} />
            <Route path="/dashboard/cv-builder" element={<ResumeBuilderPage />} />
            <Route path="/dashboard/calendar" element={<CareerCalendarPage />} />
            <Route path="/dashboard/xp-center" element={<XpCenterPage />} />
            <Route path="/dashboard/rewards" element={<RewardsDashboardPage />} />
            <Route path="/dashboard/rewards/exchange" element={<ExchangeXpPage />} />
            <Route path="/dashboard/rewards/withdraw" element={<WithdrawRewardPage />} />
            <Route path="/dashboard/rewards/transactions" element={<RewardTransactionsPage />} />
            <Route path="/dashboard/career" element={<CareerCenterPage />} />
            <Route path="/dashboard/community" element={<CommunityPage />} />
            <Route path="/dashboard/messages" element={<MessagesPage />} />
          </Route>
        </Route>

        {/* PROTECTED COMPANY PORTAL ROUTES */}
        <Route element={<CompanyRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/company" element={<CompanyDashboardPage />} />
            <Route path="/company/profile" element={<CompanyProfilePage />} />
            <Route path="/company/jobs" element={<CompanyJobsPage />} />
            <Route path="/company/applicants" element={<CompanyApplicantsPage />} />
            <Route path="/company/interviews" element={<CompanyInterviewsPage />} />
            <Route path="/company/calendar" element={<CareerCalendarPage />} />
            <Route path="/company/talents" element={<CompanyTalentsPage />} />
            <Route path="/company/projects" element={<CompanyProjectsPage />} />
            <Route path="/company/messages" element={<MessagesPage />} />
            <Route path="/company/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* PROTECTED ADMIN ROUTES */}
        <Route element={<AdminRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/courses" element={<AdminCoursesPage />} />
            <Route path="/admin/assessments" element={<AdminAssessmentsPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/companies" element={<AdminCompaniesPage />} />
            <Route path="/admin/jobs" element={<AdminJobsPage />} />
            <Route path="/admin/career-roadmap" element={<AdminCareerRoadmapPage />} />
            <Route path="/admin/community-content" element={<AdminCommunityContentPage />} />
            <Route path="/admin/rewards" element={<AdminRewardsPage />} />
            <Route path="/admin/rewards/withdrawals" element={<AdminWithdrawalsPage />} />
            <Route path="/admin/rewards/settings" element={<AdminRewardSettingsPage />} />
            <Route path="/admin/rewards/reports" element={<AdminRewardReportsPage />} />
            <Route path="/admin/seasonal-effects" element={<AdminSeasonalEffectsPage />} />
            <Route path="/admin/security-support" element={<AdminSecuritySupportPage />} />
            <Route path="/admin/messages" element={<MessagesPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
