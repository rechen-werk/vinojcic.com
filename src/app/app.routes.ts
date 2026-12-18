import { mapToCanActivate, Routes } from '@angular/router';
import { HomeComponent } from './routes/home/home.component';
import { RoleGuard } from '../services/guards/RoleGuard';
import { RegisteredGuard } from '../services/guards/RegisteredGuard';
import { UUIDGuard } from '../services/guards/UUIDGuard';
import { guestGuard } from '../services/guards/GuestGuard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  {
    path: 'contact',
    loadComponent: () => import('./routes/contact/contact.component').then((module) => module.ContactComponent),
  },
  {
    path: 'impressum',
    loadComponent: () => import('./routes/impressum/impressum').then((module) => module.Impressum),
  },
  {
    path: 'login',
    loadComponent: () => import('./routes/login/login.component').then((module) => module.LoginComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./routes/dashboard/dashboard.component').then((module) => module.DashboardComponent),
    canActivate: mapToCanActivate([RegisteredGuard]),
    data: { hideFooter: true },
  },
  {
    path: 'register/:uuid',
    loadComponent: () => import('./routes/register/register.component').then((module) => module.RegisterComponent),
    canActivate: mapToCanActivate([UUIDGuard]),
  },
  {
    path: 'reset-password/:uuid',
    loadComponent: () => import('./routes/reset-password/reset-password').then((module) => module.ResetPassword),
    canActivate: mapToCanActivate([UUIDGuard]),
  },
  {
    path: 'settings',
    loadComponent: () => import('./routes/settings/settings').then((module) => module.Settings),
    canActivate: mapToCanActivate([RegisteredGuard]),
    data: { hideFooter: true },
  },

  {
    path: 'admin-panel',
    loadComponent: () => import('./routes/dashboard/admin-panel/admin-panel').then((module) => module.AdminPanel),
    canActivate: mapToCanActivate([RoleGuard]),
    data: { roles: ['ROLE_ADMIN'], hideFooter: true },
  },
  {
    path: '**',
    loadComponent: () => import('./routes/not-found/not-found.component').then((module) => module.NotFoundComponent),
  },
];
