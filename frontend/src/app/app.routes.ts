import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { ApiConfig } from './core/api';
import { redirectIfEntered, requireRole } from './core/session';

/** App đóng gói không có trang giới thiệu, vào thẳng đăng nhập. */
const webOnly: CanActivateFn = () => !inject(ApiConfig).native || inject(Router).parseUrl('/login');

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [webOnly, redirectIfEntered],
    loadComponent: () => import('./pages/landing').then((m) => m.Landing),
  },
  {
    path: 'login',
    canActivate: [redirectIfEntered],
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./pages/auth-callback').then((m) => m.AuthCallback),
  },
  {
    path: 'theme',
    canActivate: [redirectIfEntered],
    loadComponent: () => import('./pages/public-appearance').then((m) => m.PublicAppearance),
  },
  {
    path: '',
    canActivate: [requireRole('owner', 'teacher', 'parent', 'student', 'admin')],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'owner',
        canActivate: [requireRole('owner')],
        children: [
          { path: '', loadComponent: () => import('./pages/owner-home').then((m) => m.OwnerHome) },
          {
            path: 'collect',
            loadComponent: () => import('./pages/collect').then((m) => m.Collect),
          },
          { path: 'risk', loadComponent: () => import('./pages/risk').then((m) => m.Risk) },
          {
            path: 'classes',
            loadComponent: () => import('./pages/class-list').then((m) => m.ClassList),
          },
          {
            path: 'classes/new',
            loadComponent: () => import('./pages/class-form').then((m) => m.ClassForm),
          },
          {
            path: 'classes/:classId',
            loadComponent: () => import('./pages/class-detail').then((m) => m.ClassDetail),
          },
          {
            path: 'classes/:classId/students/new',
            loadComponent: () => import('./pages/student-form').then((m) => m.StudentForm),
          },
          { path: 'fees', loadComponent: () => import('./pages/fees').then((m) => m.Fees) },
          { path: 'report', loadComponent: () => import('./pages/report').then((m) => m.Report) },
          {
            path: 'accounts',
            loadComponent: () => import('./pages/accounts').then((m) => m.Accounts),
          },
          { path: 'more', loadComponent: () => import('./pages/more').then((m) => m.More) },
          { path: 'staff', loadComponent: () => import('./pages/staff').then((m) => m.StaffList) },
          {
            path: 'staff/new',
            loadComponent: () => import('./pages/staff-form').then((m) => m.StaffForm),
          },
          { path: 'leads', loadComponent: () => import('./pages/leads').then((m) => m.Leads) },
          {
            path: 'leads/new',
            loadComponent: () => import('./pages/lead-form').then((m) => m.LeadForm),
          },
          { path: 'slots', loadComponent: () => import('./pages/slots').then((m) => m.Slots) },
          {
            path: 'slots/new',
            loadComponent: () => import('./pages/slot-form').then((m) => m.SlotForm),
          },
          { path: 'rooms', loadComponent: () => import('./pages/rooms').then((m) => m.Rooms) },
          { path: 'bills', loadComponent: () => import('./pages/bills').then((m) => m.Bills) },
          { path: 'pay', loadComponent: () => import('./pages/pay').then((m) => m.Pay) },
          { path: 'cash', loadComponent: () => import('./pages/cash').then((m) => m.Cash) },
          { path: 'bank', loadComponent: () => import('./pages/bank').then((m) => m.Bank) },
          { path: 'exams', loadComponent: () => import('./pages/exams').then((m) => m.Exams) },
          { path: 'marks', loadComponent: () => import('./pages/marks').then((m) => m.Marks) },
          { path: 'docs', loadComponent: () => import('./pages/docs').then((m) => m.Docs) },
          { path: 'plan', loadComponent: () => import('./pages/plan').then((m) => m.Plan) },
          {
            path: 'checkout',
            loadComponent: () => import('./pages/checkout').then((m) => m.Checkout),
          },
          { path: 'legal', loadComponent: () => import('./pages/legal').then((m) => m.Legal) },
          {
            path: 'legal/edit',
            loadComponent: () => import('./pages/legal-edit').then((m) => m.LegalEdit),
          },
          {
            path: 'legal/teachers/:staffId',
            loadComponent: () => import('./pages/legal-teacher').then((m) => m.LegalTeacher),
          },
          {
            path: 'legal/doc',
            loadComponent: () => import('./pages/legal-doc').then((m) => m.LegalDoc),
          },
        ],
      },
      {
        path: 'teacher',
        canActivate: [requireRole('teacher')],
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/teacher-home').then((m) => m.TeacherHome),
          },
          {
            path: 'classes/:classId/attendance',
            loadComponent: () => import('./pages/attendance').then((m) => m.Attendance),
          },
          {
            path: 'classes/:classId/hw/new',
            loadComponent: () => import('./pages/hw-form').then((m) => m.HwForm),
          },
          { path: 'hw', loadComponent: () => import('./pages/hw-list').then((m) => m.HwList) },
          {
            path: 'hw/:hwId/grade',
            loadComponent: () => import('./pages/hw-grade').then((m) => m.HwGrade),
          },
          { path: 'leaves', loadComponent: () => import('./pages/leaves').then((m) => m.Leaves) },
          {
            path: 'report03',
            loadComponent: () => import('./pages/report03').then((m) => m.Report03),
          },
        ],
      },
      {
        path: 'parent',
        canActivate: [requireRole('parent')],
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/parent-home').then((m) => m.ParentHome),
          },
          {
            path: 'fee',
            loadComponent: () => import('./pages/parent-fee').then((m) => m.ParentFee),
          },
          {
            path: 'leave',
            loadComponent: () => import('./pages/parent-leave').then((m) => m.ParentLeave),
          },
          {
            path: 'notices',
            loadComponent: () => import('./pages/parent-notices').then((m) => m.ParentNotices),
          },
        ],
      },
      {
        path: 'student',
        canActivate: [requireRole('student')],
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/student-home').then((m) => m.StudentHome),
          },
          {
            path: 'hw',
            loadComponent: () => import('./pages/student-hw').then((m) => m.StudentHw),
          },
          {
            path: 'hw/:hwId/submit',
            loadComponent: () => import('./pages/student-submit').then((m) => m.StudentSubmit),
          },
          {
            path: 'scores',
            loadComponent: () => import('./pages/student-scores').then((m) => m.StudentScores),
          },
          {
            path: 'study',
            loadComponent: () => import('./pages/student-study').then((m) => m.StudentStudy),
          },
        ],
      },
      {
        path: 'admin',
        canActivate: [requireRole('admin')],
        children: [
          { path: '', loadComponent: () => import('./pages/admin-home').then((m) => m.AdminHome) },
          { path: 'jobs', loadComponent: () => import('./pages/jobs').then((m) => m.Jobs) },
          {
            path: 'tenants',
            loadComponent: () => import('./pages/tenants').then((m) => m.Tenants),
          },
          {
            path: 'tenants/new',
            loadComponent: () => import('./pages/tenant-form').then((m) => m.TenantForm),
          },
          { path: 'subs', loadComponent: () => import('./pages/subs').then((m) => m.Subs) },
        ],
      },
      {
        path: 'students/:studentId',
        loadComponent: () => import('./pages/student-detail').then((m) => m.StudentDetail),
      },
      {
        path: 'students/:studentId/report',
        loadComponent: () => import('./pages/student-report').then((m) => m.StudentReport),
      },
      {
        path: 'password',
        loadComponent: () => import('./pages/password').then((m) => m.Password),
      },
      {
        path: 'payment/result',
        loadComponent: () => import('./pages/payment-result').then((m) => m.PaymentResult),
      },
      {
        path: 'appearance',
        loadComponent: () => import('./pages/appearance').then((m) => m.AppearancePage),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
