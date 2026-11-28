import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { ProjectService, ProjectDto } from './project.service';
import { ProjectContextService } from './project-context.service';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private entering = false;

  constructor(
    private auth: AuthService,
    private userService: UserService,
    private projectService: ProjectService,
    private projectCtx: ProjectContextService,
    private router: Router
  ) {}

  /** Entra directo al único proyecto del usuario (lo crea si no existe). */
  async enterUserProject(): Promise<void> {
    if (this.entering) return;
    this.entering = true;

    try {
      const firebaseUser = this.auth.getCurrentUser();
      if (!firebaseUser?.email) {
        this.router.navigate(['/login']);
        return;
      }

      let mongoUserId = this.auth.getMongoUserId();
      let ownProjects: ProjectDto[] = [];

      try {
        const resp: any = await firstValueFrom(this.userService.getUserByEmail(firebaseUser.email));
        mongoUserId = resp?.user?._id || mongoUserId;
        if (Array.isArray(resp?.user?.proyectos)) {
          ownProjects = resp.user.proyectos;
        }
      } catch {
        const created: any = await firstValueFrom(this.userService.registerUser(firebaseUser));
        mongoUserId = created?.user?._id || mongoUserId;
      }

      if (!mongoUserId) {
        this.router.navigate(['/login']);
        return;
      }

      if (!ownProjects.length) {
        ownProjects = await firstValueFrom(this.projectService.getProjectsByUser(mongoUserId)) || [];
      }

      let project = ownProjects[0];
      if (!project?._id) {
        const name = firebaseUser.displayName
          || firebaseUser.email.split('@')[0]
          || 'Mi proyecto';
        project = await firstValueFrom(this.projectService.createProject({
          userId: mongoUserId,
          name,
          sector: '',
          description: '',
          enabledTabs: ['customers', 'events', 'settings'],
          horario: { dias: [1, 2, 3, 4, 5], horaInicio: '09:00', horaFin: '18:00' }
        }));
      }

      if (!project?._id) {
        this.router.navigate(['/login']);
        return;
      }

      // Refrescar proyecto completo por si faltan campos (horario, etc.)
      try {
        project = await firstValueFrom(this.projectService.getProjectById(project._id));
      } catch {}

      this.projectCtx.setProject(project);
      await this.router.navigate(['/events']);
    } catch (error) {
      console.error('No se pudo entrar al proyecto:', error);
      this.router.navigate(['/login']);
    } finally {
      this.entering = false;
    }
  }
}
