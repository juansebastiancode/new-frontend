import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ProjectContextService } from '../services/project-context.service';
import { AuthService } from '../services/auth.service';

const routeToTabMap: { [key: string]: string } = {
  'customers': 'customers',
  'settings': 'settings',
  'events': 'events',
};

export const TabPermissionGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const ctx = inject(ProjectContextService);
  const auth = inject(AuthService);

  const currentProject = ctx.getCurrent();
  if (!currentProject) return true;

  const urlSegments = route.url.map(s => s.path);
  const lastSegment = urlSegments[urlSegments.length - 1];
  const tabKey = routeToTabMap[lastSegment];
  if (!tabKey) return true;

  const mongoUserId = auth.getMongoUserId();
  const isProjectOwner = mongoUserId && currentProject.userId && String(currentProject.userId) === String(mongoUserId);
  if (isProjectOwner) return true;
  if (!mongoUserId) return true;

  const allowedTabs = currentProject.allowedTabs;
  if (!allowedTabs || !Array.isArray(allowedTabs)) {
    router.navigate(['/dashboard']);
    return false;
  }

  if (allowedTabs.includes(tabKey)) return true;

  const projectId = (route.params as any)['projectId'];
  const validTabsOrder = ['events', 'customers', 'settings'];
  const firstAllowed = allowedTabs.find((t: string) => validTabsOrder.includes(t));
  if (projectId && firstAllowed) {
    router.navigate(['/p', projectId, firstAllowed]);
  } else {
    router.navigate(['/dashboard']);
  }
  return false;
};
