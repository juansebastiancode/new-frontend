import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { ProjectContextService } from '../services/project-context.service';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { ProjectService, ProjectDto } from '../services/project.service';

export const ProjectGuard: CanActivateFn = () => {
  const router = inject(Router);
  const ctx = inject(ProjectContextService);
  const auth = inject(AuthService);
  const userService = inject(UserService);
  const projectService = inject(ProjectService);

  const currentUser = auth.getCurrentUser();
  const email = currentUser?.email;
  if (!email) {
    router.navigate(['/login']);
    return false;
  }

  if (ctx.getCurrent()?._id) {
    return true;
  }

  const loadOrCreateProject = (mongoUserId: string, ownProjects: ProjectDto[]) => {
    if (ownProjects[0]?._id) {
      return projectService.getProjectById(ownProjects[0]._id!).pipe(
        map((full) => {
          ctx.setProject(full || ownProjects[0]);
          return true;
        }),
        catchError(() => {
          ctx.setProject(ownProjects[0]);
          return of(true);
        })
      );
    }

    return projectService.getProjectsByUser(mongoUserId).pipe(
      switchMap((list) => {
        if (list?.[0]?._id) {
          return projectService.getProjectById(list[0]._id!).pipe(
            map((full) => {
              ctx.setProject(full || list[0]);
              return true;
            }),
            catchError(() => {
              ctx.setProject(list[0]);
              return of(true);
            })
          );
        }

        const name = currentUser!.displayName || email!.split('@')[0] || 'Mi proyecto';
        return projectService.createProject({
          userId: mongoUserId,
          name,
          sector: '',
          description: '',
          enabledTabs: ['customers', 'events', 'settings'],
          horario: { dias: [1, 2, 3, 4, 5], horaInicio: '09:00', horaFin: '18:00' }
        }).pipe(
          map((created) => {
            ctx.setProject(created);
            return true;
          }),
          catchError(() => {
            router.navigate(['/login']);
            return of(false);
          })
        );
      }),
      catchError(() => {
        router.navigate(['/login']);
        return of(false);
      })
    );
  };

  return userService.getUserByEmail(email).pipe(
    switchMap((resp: any) => {
      const mongoUserId = resp?.user?._id || auth.getMongoUserId();
      if (!mongoUserId) {
        router.navigate(['/login']);
        return of(false);
      }
      const ownProjects: ProjectDto[] = Array.isArray(resp?.user?.proyectos) ? resp.user.proyectos : [];
      return loadOrCreateProject(mongoUserId, ownProjects);
    }),
    catchError(() =>
      userService.registerUser(currentUser!).pipe(
        switchMap((created: any) => {
          const mongoUserId = created?.user?._id;
          if (!mongoUserId) {
            router.navigate(['/login']);
            return of(false);
          }
          return loadOrCreateProject(mongoUserId, []);
        }),
        catchError(() => {
          router.navigate(['/login']);
          return of(false);
        })
      )
    )
  );
};
