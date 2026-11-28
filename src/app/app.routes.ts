import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { SignupComponent } from './signup/signup.component';
import { LoginComponent } from './login/login.component';
import { AuthGuard } from './guards/auth.guard';
import { ProfileComponent } from './profile/profile.component';
import { CustomersComponent } from './customers/customers.component';
import { ProjectGuard } from './guards/project.guard';
import { SettingsComponent } from './settings/settings.component';
import { EventsComponent } from './events/events.component';
import { WebComponent } from './web/web.component';

export const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'customers', component: CustomersComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'settings', component: SettingsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'events', component: EventsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'web', component: WebComponent, canActivate: [AuthGuard, ProjectGuard] },
  // Compatibilidad con URLs antiguas con id de proyecto
  { path: 'p/:projectId/customers', redirectTo: 'customers', pathMatch: 'full' },
  { path: 'p/:projectId/settings', redirectTo: 'settings', pathMatch: 'full' },
  { path: 'p/:projectId/events', redirectTo: 'events', pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
