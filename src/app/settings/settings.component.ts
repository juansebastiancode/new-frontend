import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MenubarComponent } from '../menubar/menubar.component';
import { ProfileComponent } from '../profile/profile.component';
import { ActivatedRoute } from '@angular/router';
import { ProjectContextService } from '../services/project-context.service';
import { FormsModule } from '@angular/forms';
import { ProjectService, ProjectDto, HorarioHabitual } from '../services/project.service';
import { InvitationsService } from '../services/invitations.service';
import { AuthService } from '../services/auth.service';
import { HttpClient } from '@angular/common/http';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface UbicacionSugerencia {
  label: string;
  secondary?: string;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MenubarComponent, ProfileComponent],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit, OnDestroy {
  
  projectId: string | null = null;
  showProfile: boolean = false;
  saving: boolean = false;
  loadError: string = '';
  projectForm: Partial<ProjectDto> = { name: '', sector: '', description: '', type: '', enabledTabs: [] };
  private saveSubject = new Subject<void>();
  private ubicacionSearch$ = new Subject<string>();
  private ubicacionSearchSub?: Subscription;
  projectCreatedAt: string | undefined;
  availableTabs: { key: string; label: string }[] = [
    { key: 'customers', label: 'Clientes' },
    { key: 'events', label: 'Calendario' },
    { key: 'settings', label: 'Ajustes' }
  ];
  showDeleteModal = false;

  weekDayOptions = [
    { value: 1, label: 'Lun' },
    { value: 2, label: 'Mar' },
    { value: 3, label: 'Mié' },
    { value: 4, label: 'Jue' },
    { value: 5, label: 'Vie' },
    { value: 6, label: 'Sáb' },
    { value: 7, label: 'Dom' }
  ];

  horario: HorarioHabitual = {
    dias: [1, 2, 3, 4, 5],
    horaInicio: '09:00',
    horaFin: '14:00',
    partido: false,
    horaInicio2: '16:00',
    horaFin2: '20:00'
  };
  ubicacion = '';
  ubicacionSugerencias: UbicacionSugerencia[] = [];
  showUbicacionSugerencias = false;
  buscandoUbicacion = false;
  private selectingUbicacion = false;
  servicios: string[] = [];
  nuevoServicio = '';

  constructor(
    private route: ActivatedRoute,
    public projectCtx: ProjectContextService,
    private projectService: ProjectService,
    private invitationsService: InvitationsService,
    private auth: AuthService,
    private http: HttpClient
  ) {
    this.projectId = this.route.snapshot.paramMap.get('projectId');
    const current = this.projectCtx.getCurrent();
    if (!this.projectId && (current as any)?._id) {
      this.projectId = (current as any)._id;
    }
    if (current) {
      this.projectForm = {
        name: current.name,
        sector: current.sector,
        description: (current as any).description || '',
        type: (current as any).type || '',
        enabledTabs: (current as any).enabledTabs || []
      };
      this.projectCreatedAt = (current as any).createdAt;
      if (!this.projectForm.enabledTabs || this.projectForm.enabledTabs.length === 0) {
        this.projectForm.enabledTabs = this.availableTabs.map(t => t.key);
      }
      this.loadHorarioFromProject(current);
      this.loadUbicacionServicios(current);
    }
  }

  ngOnInit() {
    this.saveSubject.pipe(debounceTime(1000)).subscribe(() => {
      this.save();
    });
    this.ubicacionSearchSub = this.ubicacionSearch$.pipe(
      debounceTime(350),
      distinctUntilChanged(),
      switchMap((query) => {
        const q = (query || '').trim();
        if (q.length < 2) {
          this.buscandoUbicacion = false;
          this.ubicacionSugerencias = [];
          this.showUbicacionSugerencias = false;
          return of([] as UbicacionSugerencia[]);
        }
        this.buscandoUbicacion = true;
        this.showUbicacionSugerencias = true;
        const url = `${environment.apiUrl}/places?q=${encodeURIComponent(q)}`;
        return this.http.get<UbicacionSugerencia[]>(url).pipe(
          catchError(() => of([] as UbicacionSugerencia[]))
        );
      })
    ).subscribe((sugerencias) => {
      this.buscandoUbicacion = false;
      this.ubicacionSugerencias = Array.isArray(sugerencias) ? sugerencias : [];
      this.showUbicacionSugerencias = this.ubicacionSugerencias.length > 0 || this.buscandoUbicacion;
    });
    const proj = this.projectCtx.getCurrent();
    const projId = this.projectId || (proj as any)?._id;
    if (projId) {
      this.loadMembers(projId);
      this.projectService.getProjectById(projId).subscribe({
        next: (p) => {
          this.loadHorarioFromProject(p);
          this.loadUbicacionServicios(p);
          this.projectCtx.setProject(p);
        }
      });
    }
  }

  onUbicacionChange() {
    this.projectForm.ubicacion = this.ubicacion;
    const current = this.projectCtx.getCurrent();
    if (current) {
      this.projectCtx.setProject({ ...(current as any), ubicacion: this.ubicacion } as any);
    }
    this.onFormChange();
    if (this.selectingUbicacion) return;
    this.ubicacionSearch$.next(this.ubicacion);
  }

  onUbicacionFocus() {
    if (this.ubicacionSugerencias.length) {
      this.showUbicacionSugerencias = true;
    } else if ((this.ubicacion || '').trim().length >= 2) {
      this.ubicacionSearch$.next(this.ubicacion);
    }
  }

  selectUbicacion(sugerencia: UbicacionSugerencia, event?: Event) {
    event?.preventDefault();
    event?.stopPropagation();
    this.selectingUbicacion = true;
    this.ubicacion = sugerencia.label;
    this.showUbicacionSugerencias = false;
    this.ubicacionSugerencias = [];
    this.onUbicacionChange();
    setTimeout(() => { this.selectingUbicacion = false; }, 0);
  }

  addServicio() {
    const value = this.nuevoServicio.trim();
    if (!value) return;
    if (this.servicios.some(s => s.toLowerCase() === value.toLowerCase())) {
      this.nuevoServicio = '';
      return;
    }
    this.servicios = [...this.servicios, value];
    this.nuevoServicio = '';
    this.syncServicios();
  }

  removeServicio(index: number) {
    this.servicios = this.servicios.filter((_, i) => i !== index);
    this.syncServicios();
  }

  private syncServicios() {
    this.projectForm.servicios = [...this.servicios];
    const current = this.projectCtx.getCurrent();
    if (current) {
      this.projectCtx.setProject({ ...(current as any), servicios: [...this.servicios] } as any);
    }
    this.onFormChange();
  }

  private loadUbicacionServicios(project: Partial<ProjectDto> | null) {
    this.ubicacion = project?.ubicacion || '';
    this.servicios = Array.isArray(project?.servicios) ? [...project!.servicios!] : [];
    this.projectForm.ubicacion = this.ubicacion;
    this.projectForm.servicios = [...this.servicios];
  }

  isDaySelected(day: number): boolean {
    return this.horario.dias.includes(day);
  }

  toggleDay(day: number) {
    const set = new Set(this.horario.dias);
    if (set.has(day)) set.delete(day);
    else set.add(day);
    this.horario.dias = Array.from(set).sort((a, b) => a - b);
    this.onHorarioChange();
  }

  onHorarioChange() {
    if (this.horario.partido) {
      if (!this.horario.horaInicio2) this.horario.horaInicio2 = '16:00';
      if (!this.horario.horaFin2) this.horario.horaFin2 = '20:00';
    }
    this.projectForm.horario = {
      dias: [...this.horario.dias],
      horaInicio: this.horario.horaInicio,
      horaFin: this.horario.horaFin,
      partido: !!this.horario.partido,
      horaInicio2: this.horario.horaInicio2 || '16:00',
      horaFin2: this.horario.horaFin2 || '20:00'
    };
    const current = this.projectCtx.getCurrent();
    if (current) {
      this.projectCtx.setProject({ ...(current as any), horario: { ...this.projectForm.horario } } as any);
    }
    this.onFormChange();
  }

  private loadHorarioFromProject(project: Partial<ProjectDto> | null) {
    const h = project?.horario;
    this.horario = {
      dias: Array.isArray(h?.dias) && h!.dias.length ? [...h!.dias] : [1, 2, 3, 4, 5],
      horaInicio: h?.horaInicio || '09:00',
      horaFin: h?.horaFin || (h?.partido ? '14:00' : '18:00'),
      partido: !!h?.partido,
      horaInicio2: h?.horaInicio2 || '16:00',
      horaFin2: h?.horaFin2 || '20:00'
    };
    this.projectForm.horario = { ...this.horario, dias: [...this.horario.dias] };
  }

  ngOnDestroy() {
    this.saveSubject.complete();
    this.ubicacionSearch$.complete();
    this.ubicacionSearchSub?.unsubscribe();
  }

  // Participantes
  members: any[] = [];
  loadingMembers: boolean = false;
  membersError: string = '';
  pendingInvitations: any[] = [];
  loadingInvites: boolean = false;
  searchParticipants: string = '';
  // Invite modal
  showInviteModal: boolean = false;
  inviteEmail: string = '';
  inviteError: string = '';
  loadingInvite: boolean = false;
  openDropdownEmail: string | null = null;

  loadMembers(projectId: string) {
    this.loadingMembers = true;
    this.membersError = '';
    this.invitationsService.getProjectMembers(projectId).subscribe({
      next: (members) => {
        this.members = members || [];
        this.loadingMembers = false;
      },
      error: () => {
        this.loadingMembers = false;
        this.membersError = 'No se pudieron cargar los participantes';
      }
    });
    // Cargar invitaciones pendientes
    this.loadingInvites = true;
    this.invitationsService.getInvitationsByProject(projectId).subscribe({
      next: (resp: any) => {
        const invitations = Array.isArray(resp) ? resp : (resp?.invitations || []);
        this.pendingInvitations = invitations.filter((i: any) => i.status === 'pending');
        this.loadingInvites = false;
      },
      error: () => { this.loadingInvites = false; }
    });
  }

  get filteredParticipants(): any[] {
    const q = (this.searchParticipants || '').trim().toLowerCase();
    const normalizedMembers = this.members.map(m => ({
      nombre: m.nombre,
      email: m.email,
      isOwner: !!m.isOwner,
      invited: false,
      allowedTabs: m.allowedTabs || []
    }));
    const normalizedInvites = this.pendingInvitations.map((i: any) => ({
      nombre: i.inviteeEmail?.split('@')[0] || 'Usuario',
      email: i.inviteeEmail,
      isOwner: false,
      invited: true
    }));
    const all = [...normalizedMembers, ...normalizedInvites];
    if (!q) return all;
    return all.filter((p: any) =>
      (p.nombre || '').toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q)
    );
  }


  toggleParticipantDropdown(member: any, event: Event) {
    event.stopPropagation();
    const email = member?.email;
    this.openDropdownEmail = this.openDropdownEmail === email ? null : email;
  }

  @HostListener('document:click')
  onDocClick() {
    this.openDropdownEmail = null;
    this.showUbicacionSugerencias = false;
  }

  openInviteModal() {
    this.showInviteModal = true;
    this.inviteEmail = '';
    this.inviteError = '';
  }

  closeInviteModal() {
    this.showInviteModal = false;
    this.inviteEmail = '';
    this.inviteError = '';
  }

  sendInvitation() {
    const projectId = this.projectId || (this.projectCtx.getCurrent() as any)?._id;
    const inviterEmail = this.auth.getCurrentUser()?.email || '';
    if (!this.inviteEmail || !projectId || !inviterEmail) {
      this.inviteError = 'Email requerido';
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.inviteEmail)) {
      this.inviteError = 'Email no válido';
      return;
    }
    this.loadingInvite = true;
    this.invitationsService.createInvitation({ projectId, inviterEmail, inviteeEmail: this.inviteEmail }).subscribe({
      next: () => {
        this.loadingInvite = false;
        this.closeInviteModal();
        this.loadMembers(projectId);
      },
      error: (e) => {
        this.loadingInvite = false;
        this.inviteError = e?.error?.error || 'Error al enviar la invitación';
      }
    });
  }

  // Gestión de permisos
  showPermsModal: boolean = false;
  permsMember: any = null;
  permsAllowedTabs: string[] = [];
  openPerms(member: any) {
    this.permsMember = member;
    this.permsAllowedTabs = Array.isArray(member.allowedTabs) ? [...member.allowedTabs] : [];
    this.showPermsModal = true;
  }
  closePermsModal() { this.showPermsModal = false; this.permsMember = null; }
  togglePerm(tabKey: string, event: Event) {
    const input = event.target as HTMLInputElement;
    const current = new Set(this.permsAllowedTabs);
    if (input.checked) current.add(tabKey); else current.delete(tabKey);
    this.permsAllowedTabs = Array.from(current);
    // Guardar inmediatamente
    const projectId = this.projectId || (this.projectCtx.getCurrent() as any)?._id;
    if (!projectId || !this.permsMember?.email) return;
    this.invitationsService.updateMemberPermissions(projectId, this.permsMember.email, this.permsAllowedTabs).subscribe({
      next: () => {
        this.members = this.members.map(m => m.email === this.permsMember.email ? { ...m, allowedTabs: [...this.permsAllowedTabs] } : m);
      }
    });
  }
  

  onFormChange() {
    this.saveSubject.next();
  }

  getFormattedDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  getTabIcon(tabKey: string): string {
    const iconMap: { [key: string]: string } = {
      'roadmap': 'fas fa-flag',
      'statistics': 'fas fa-chart-bar',
      'map': 'fas fa-map',
      'inventory': 'fas fa-clipboard',
      'customers': 'fas fa-user',
      'orders': 'fas fa-box',
      'tasks': 'fas fa-square-check',
      'events': 'fas fa-calendar',
      'meetings': 'fas fa-calendar-check',
      'credentials': 'fas fa-id-card',
      'technology': 'fas fa-laptop',
      'documents': 'fas fa-file',
      'invoices': 'fas fa-file-lines',
      'financials': 'fas fa-dollar',
      'budgets': 'fas fa-file-lines',
      'marketing': 'fas fa-star',
      'rnd': 'fas fa-lightbulb',
      'legal': 'fas fa-gavel'
    };
    return iconMap[tabKey] || '';
  }

  toggleProfile() { this.showProfile = !this.showProfile; }
  closeProfile() { this.showProfile = false; }

  toggleTab(tabKey: string, event: Event) {
    const target = event.target as HTMLInputElement;

    if (!this.projectForm.enabledTabs) {
      this.projectForm.enabledTabs = [];
    }

    const currentTabs = new Set(this.projectForm.enabledTabs);
    if (target.checked) {
      currentTabs.add(tabKey);
    } else {
      currentTabs.delete(tabKey);
    }
    const newEnabledTabs = Array.from(currentTabs);
    this.projectForm.enabledTabs = newEnabledTabs;

    // Reflejar de inmediato en el menú
    const current = this.projectCtx.getCurrent();
    if (current) {
      this.projectCtx.setProject({ ...(current as any), enabledTabs: newEnabledTabs } as any);
    }

    // Guardar fallback global para cuando no haya proyecto seleccionado
    try { localStorage.setItem('enabledTabsDefault', JSON.stringify(newEnabledTabs)); } catch {}

    // Guardar en BBDD
    if (!this.projectId) {
      this.loadError = 'Abre Ajustes desde un proyecto para guardar los cambios.';
      return;
    }

    this.projectService.updateProject(this.projectId, { enabledTabs: newEnabledTabs }).subscribe({
      next: (proj) => {
        // Asegurar sincronización final
        this.projectCtx.setProject(proj);
        try { localStorage.setItem('enabledTabsDefault', JSON.stringify(proj.enabledTabs || [])); } catch {}
      },
      error: (err) => {
        console.error(err);
        this.loadError = 'No se pudo guardar la visibilidad de tabs';
      }
    });
  }

  async save() {
    if (!this.projectId) {
      this.loadError = 'Abre Ajustes desde un proyecto para guardar los cambios.';
      return;
    }
    this.saving = true;
    this.loadError = '';
    this.projectService.updateProject(this.projectId, this.projectForm).subscribe({
      next: (proj) => {
        // Actualizar contexto local
        this.projectCtx.setProject(proj);
        try { localStorage.setItem('enabledTabsDefault', JSON.stringify(proj.enabledTabs || [])); } catch {}
        this.saving = false;
      },
      error: (err) => {
        this.saving = false;
        this.loadError = 'No se pudo guardar los cambios';
        console.error(err);
      }
    });
  }

  async deleteProject() {
    if (!this.projectId) return;
    this.saving = true;
    this.projectService.deleteProject(this.projectId).subscribe({
      next: () => {
        this.saving = false;
        this.showDeleteModal = false;
        this.projectCtx.clear();
        window.location.href = '/dashboard';
      },
      error: (err) => {
        this.saving = false;
        this.showDeleteModal = false;
        // Si es 404 (not found), redirigir: como si ya se eliminó
        if (err.status === 404) {
          this.projectCtx.clear();
          window.location.href = '/dashboard';
        } else {
          this.loadError = 'No se pudo eliminar el proyecto';
          console.error(err);
        }
      }
    });
  }

  removeMember(member: any) {
    if (!this.projectId || !member.email) return;

    if (!confirm(`¿Seguro que quieres expulsar a ${member.nombre || member.email} del proyecto?`)) {
      return;
    }

    this.invitationsService.removeMember(this.projectId, member.email).subscribe({
      next: () => {
        console.log('Miembro expulsado');
        if (this.projectId) {
          this.loadMembers(this.projectId); // Recargar la lista de participantes
        }
      },
      error: (err) => {
        console.error('Error expulsando miembro:', err);
        alert('Error al expulsar al miembro');
      }
    });
  }
}


