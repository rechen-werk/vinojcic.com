import { mapToCanActivate, Routes } from '@angular/router';
import { HomeComponent } from './routes/home/home.component';
import { NotFoundComponent } from './routes/not-found/not-found.component';
import { ContactComponent } from './routes/contact/contact.component';
import { DashboardComponent } from './routes/dashboard/dashboard.component';
import { RegisterComponent } from './routes/register/register.component';
import { Impressum } from './routes/impressum/impressum';
import { RoleGuard } from '../services/guards/RoleGuard';
import { RegisteredGuard } from '../services/guards/RegisteredGuard';
import { AdminPanel } from './routes/dashboard/admin-panel/admin-panel';
import { UUIDGuard } from '../services/guards/UUIDGuard';
import { Settings } from './routes/settings/settings';
import { ResetPassword } from './routes/reset-password/reset-password';

export const routes: Routes = [
  { path: 'contact', component: ContactComponent },
  { path: 'impressum', component: Impressum },
  {
    path: 'login',
    loadComponent: () => import('./routes/login/login.component').then((module) => module.LoginComponent),
  },
  { path: 'dashboard', component: DashboardComponent, canActivate: mapToCanActivate([RegisteredGuard]) },

  { path: 'register/:uuid', component: RegisterComponent, canActivate: mapToCanActivate([UUIDGuard]) },
  { path: 'reset-password/:uuid', component: ResetPassword, canActivate: mapToCanActivate([UUIDGuard]) },
  {
    path: 'settings',
    component: Settings,
    canActivate: mapToCanActivate([RegisteredGuard]),
    data: { hideFooter: true },
  },

  // Apps
  {
    path: 'admin-panel',
    component: AdminPanel,
    canActivate: mapToCanActivate([RoleGuard]),
    data: { roles: ['ROLE_ADMIN'], hideFooter: true },
  },
  // todo

  // Fallback
  { path: '', component: HomeComponent },
  { path: '**', component: NotFoundComponent },
];
