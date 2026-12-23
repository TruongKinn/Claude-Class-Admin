import { Routes } from '@angular/router';
import { redirectIfEntered, requireRole } from './core/session';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    canActivate: [redirectIfEntered],
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [requireRole('owner', 'teacher')],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'owner',
        canActivate: [requireRole('owner')],
        children: [
          { path: '', loadComponent: () => import('./pages/owner-home').then((m) => m.OwnerHome) },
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
        ],
      },
      {
        path: 'students/:studentId',
        loadComponent: () => import('./pages/student-detail').then((m) => m.StudentDetail),
      },
      {
        path: 'appearance',
        loadComponent: () => import('./pages/appearance').then((m) => m.AppearancePage),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
