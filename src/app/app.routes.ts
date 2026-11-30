import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { LoginComponent } from './login/login.component';
import { AuthGuard } from './guards/auth.guard';
import { ProfileComponent } from './profile/profile.component';
import { CustomersComponent } from './customers/customers.component';
import { ProjectGuard } from './guards/project.guard';
import { SettingsComponent } from './settings/settings.component';
import { EventsComponent } from './events/events.component';
import { WebComponent } from './web/web.component';
import { LandingComponent } from './landing/landing.component';
import { AgentDashboardComponent } from './agent/agent-dashboard.component';
import { AgentPublicComponent } from './agent/agent-public.component';
import { LegacyBootComponent } from './legacy/legacy-boot.component';

export const routes: Routes = [
  // Producto nuevo: perfiles inmobiliarios
  { path: '', component: LandingComponent },
  { path: 'signup', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: AgentDashboardComponent, canActivate: [AuthGuard] },
  { path: 'u/:slug', component: AgentPublicComponent },

  // Legacy aislado (código antiguo, no borrar)
  { path: 'legacy', component: LegacyBootComponent, canActivate: [AuthGuard] },
  { path: 'legacy/boot', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'legacy/profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'legacy/customers', component: CustomersComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'legacy/settings', component: SettingsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'legacy/events', component: EventsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'legacy/web', component: WebComponent, canActivate: [AuthGuard, ProjectGuard] },

  // Paths históricos del legacy (siguen vivos para no romper navegación interna vieja)
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'customers', component: CustomersComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'settings', component: SettingsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'events', component: EventsComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'web', component: WebComponent, canActivate: [AuthGuard, ProjectGuard] },
  { path: 'p/:projectId/customers', redirectTo: 'customers', pathMatch: 'full' },
  { path: 'p/:projectId/settings', redirectTo: 'settings', pathMatch: 'full' },
  { path: 'p/:projectId/events', redirectTo: 'events', pathMatch: 'full' },

  { path: '**', redirectTo: '' },
];
