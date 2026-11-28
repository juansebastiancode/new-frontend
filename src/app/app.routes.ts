import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { SignupComponent } from './signup/signup.component';
import { LoginComponent } from './login/login.component';
import { AuthGuard } from './guards/auth.guard';
import { ProfileComponent } from './profile/profile.component';
import { CustomersComponent } from './customers/customers.component';
import { ProjectGuard } from './guards/project.guard';
import { TabPermissionGuard } from './guards/tab-permission.guard';
import { SettingsComponent } from './settings/settings.component';
import { EventsComponent } from './events/events.component';

export const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'customers', component: CustomersComponent, canActivate: [AuthGuard] },
  { path: 'settings', component: SettingsComponent, canActivate: [AuthGuard] },
  { path: 'events', component: EventsComponent, canActivate: [AuthGuard] },
  { path: 'p/:projectId/customers', component: CustomersComponent, canActivate: [AuthGuard, ProjectGuard, TabPermissionGuard] },
  { path: 'p/:projectId/settings', component: SettingsComponent, canActivate: [AuthGuard, ProjectGuard, TabPermissionGuard] },
  { path: 'p/:projectId/events', component: EventsComponent, canActivate: [AuthGuard, ProjectGuard, TabPermissionGuard] },
  { path: '**', redirectTo: '' },
];
