import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AdminRoute } from "@/routes/AdminRoute";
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
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminCoursesPage = lazy(() => import("@/pages/admin/AdminCoursesPage"));
const AdminAssessmentsPage = lazy(() => import("@/pages/admin/AdminAssessmentsPage"));
const AdminProjectsPage = lazy(() => import("@/pages/admin/AdminProjectsPage"));
const AdminRewardsPage = lazy(() => import("@/pages/admin/AdminRewardsPage"));
const AdminWithdrawalsPage = lazy(() => import("@/pages/admin/AdminWithdrawalsPage"));
const AdminRewardSettingsPage = lazy(() => import("@/pages/admin/AdminRewardSettingsPage"));
const AdminRewardReportsPage = lazy(() => import("@/pages/admin/AdminRewardReportsPage"));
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
        </Route>

        {/* AUTH ROUTES */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
        </Route>

        {/* ONBOARDING */}
        <Route element={<ProtectedRoute requireOnboarding={false} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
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
            <Route path="/dashboard/xp-center" element={<XpCenterPage />} />
            <Route path="/dashboard/rewards" element={<RewardsDashboardPage />} />
            <Route path="/dashboard/rewards/exchange" element={<ExchangeXpPage />} />
            <Route path="/dashboard/rewards/withdraw" element={<WithdrawRewardPage />} />
            <Route path="/dashboard/rewards/transactions" element={<RewardTransactionsPage />} />
            <Route path="/dashboard/career" element={<CareerCenterPage />} />
            <Route path="/dashboard/community" element={<CommunityPage />} />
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
            <Route path="/admin/rewards" element={<AdminRewardsPage />} />
            <Route path="/admin/rewards/withdrawals" element={<AdminWithdrawalsPage />} />
            <Route path="/admin/rewards/settings" element={<AdminRewardSettingsPage />} />
            <Route path="/admin/rewards/reports" element={<AdminRewardReportsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
