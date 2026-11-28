import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { MenubarComponent } from '../menubar/menubar.component';
import { ProfileComponent } from '../profile/profile.component';
import { ProjectContextService } from '../services/project-context.service';
import { ProjectService, WebPublica, HorarioHabitual } from '../services/project.service';

@Component({
  selector: 'app-web',
  standalone: true,
  imports: [CommonModule, FormsModule, MenubarComponent, ProfileComponent],
  template: `
    <div class="web-page">
      <app-menubar (profileClick)="toggleProfile()"></app-menubar>
      <div class="main-content">
        <div class="web-container">
          <h2>Web</h2>
          <p class="subtitle">Así se verá tu página pública.</p>

          <div class="preview-card">
            <div class="photo-placeholder">
              <i class="fas fa-image"></i>
              <span>Foto (próximamente)</span>
            </div>

            <input
              class="public-name"
              type="text"
              [(ngModel)]="web.nombrePublico"
              (ngModelChange)="onChange()"
              placeholder="Nombre público"
            />

            <textarea
              class="public-desc"
              rows="4"
              [(ngModel)]="web.descripcionPublica"
              (ngModelChange)="onChange()"
              placeholder="Descripción pública de tu negocio..."
            ></textarea>

            <div class="info-box" *ngIf="ubicacion">
              <div class="info-title">Ubicación</div>
              <div class="info-text">{{ ubicacion }}</div>
            </div>

            <div class="info-box" *ngIf="servicios.length">
              <div class="info-title">Servicios</div>
              <div class="services-wrap">
                <span class="service-tag" *ngFor="let s of servicios">{{ s }}</span>
              </div>
            </div>

            <div class="horario-box">
              <div class="horario-title">Horario de apertura</div>
              <div class="horario-list">
                <div class="horario-row" *ngFor="let row of horarioRows" [class.closed]="row.closed">
                  <div class="horario-day">{{ row.day }}</div>
                  <div class="horario-slots">
                    <ng-container *ngIf="!row.closed; else cerrado">
                      <div *ngFor="let slot of row.slots">{{ slot }}</div>
                    </ng-container>
                    <ng-template #cerrado>Cerrado</ng-template>
                  </div>
                </div>
              </div>
              <p class="horario-hint">Se configura en Ajustes</p>
            </div>
          </div>

          <span class="status" *ngIf="saving">Guardando...</span>
          <span class="error" *ngIf="error">{{ error }}</span>
        </div>
      </div>
      <app-profile *ngIf="showProfile" (closeProfile)="closeProfile()"></app-profile>
    </div>
  `,
  styles: [`
    .web-page {
      width: 100%;
      height: 100vh;
      background: #fff;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .main-content {
      margin-left: 250px;
      height: 100vh;
      overflow: auto;
      background: #fff;
    }
    .web-container {
      padding: 28px 32px 40px;
      max-width: 720px;
    }
    h2 {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
      color: #111;
    }
    .subtitle {
      margin: 6px 0 24px;
      color: #6b7280;
      font-size: 14px;
    }
    .preview-card {
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.08);
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .photo-placeholder {
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: 12px;
      background: #f3f4f6;
      color: #9ca3af;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
    }
    .photo-placeholder i { font-size: 28px; }
    .public-name {
      border: none;
      outline: none;
      font-size: 32px;
      font-weight: 700;
      color: #111;
      padding: 0;
      background: transparent;
      width: 100%;
    }
    .public-name::placeholder { color: #d1d5db; }
    .public-desc {
      border: none;
      outline: none;
      resize: none;
      font-size: 15px;
      line-height: 1.5;
      color: #374151;
      padding: 0;
      background: transparent;
      width: 100%;
      min-height: 96px;
    }
    .public-desc::placeholder { color: #d1d5db; }
    .info-box,
    .horario-box {
      margin-top: 8px;
      padding: 18px 16px;
      border-radius: 12px;
      background: #f9fafb;
    }
    .info-title {
      font-size: 15px;
      font-weight: 700;
      color: #111;
      margin-bottom: 10px;
    }
    .info-text {
      font-size: 14px;
      color: #374151;
      line-height: 1.45;
    }
    .services-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .service-tag {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 999px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 600;
      color: #111;
    }
    .horario-title {
      font-size: 15px;
      font-weight: 700;
      color: #111;
      margin-bottom: 14px;
    }
    .horario-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .horario-row {
      display: grid;
      grid-template-columns: 110px 1fr;
      gap: 12px;
      align-items: start;
    }
    .horario-day {
      font-size: 14px;
      font-weight: 600;
      color: #111;
      text-transform: lowercase;
    }
    .horario-slots {
      font-size: 14px;
      color: #374151;
      line-height: 1.45;
    }
    .horario-row.closed .horario-slots {
      color: #9ca3af;
    }
    .horario-hint {
      margin: 14px 0 0;
      font-size: 12px;
      color: #9ca3af;
    }
    .status { display: block; margin-top: 12px; font-size: 13px; color: #6b7280; }
    .error { display: block; margin-top: 12px; font-size: 13px; color: #dc2626; }
    @media (max-width: 768px) {
      .main-content { margin-left: 0; }
      .web-container { padding: 20px 16px 32px; }
      .public-name { font-size: 26px; }
    }
  `]
})
export class WebComponent implements OnInit, OnDestroy {
  showProfile = false;
  saving = false;
  error = '';
  web: WebPublica = { nombrePublico: '', descripcionPublica: '', fotoUrl: '' };
  horario: HorarioHabitual = { dias: [1, 2, 3, 4, 5], horaInicio: '09:00', horaFin: '18:00' };
  ubicacion = '';
  servicios: string[] = [];

  private saveSubject = new Subject<void>();
  private readonly weekDaysFull: Array<{ value: number; label: string }> = [
    { value: 1, label: 'lunes' },
    { value: 2, label: 'martes' },
    { value: 3, label: 'miércoles' },
    { value: 4, label: 'jueves' },
    { value: 5, label: 'viernes' },
    { value: 6, label: 'sábado' },
    { value: 7, label: 'domingo' }
  ];

  constructor(
    private projectCtx: ProjectContextService,
    private projectService: ProjectService
  ) {}

  get horarioRows(): Array<{ day: string; closed: boolean; slots: string[] }> {
    const openDays = new Set(this.horario.dias || []);
    const first = `${this.horario.horaInicio || '09:00'} - ${this.horario.horaFin || '18:00'}`;
    const slots = [first];
    if (this.horario.partido) {
      slots.push(`${this.horario.horaInicio2 || '16:00'} - ${this.horario.horaFin2 || '20:00'}`);
    }

    return this.weekDaysFull.map((d) => {
      const open = openDays.has(d.value);
      return {
        day: d.label,
        closed: !open,
        slots: open ? slots : []
      };
    });
  }

  ngOnInit() {
    this.loadFromProject();
    this.saveSubject.pipe(debounceTime(800)).subscribe(() => this.save());
    this.projectCtx.currentProject$.subscribe(() => this.loadFromProject());
  }

  ngOnDestroy() {
    this.saveSubject.complete();
  }

  onChange() {
    this.saveSubject.next();
  }

  toggleProfile() { this.showProfile = !this.showProfile; }
  closeProfile() { this.showProfile = false; }

  private loadFromProject() {
    const project = this.projectCtx.getCurrent();
    if (!project) return;
    this.web = {
      nombrePublico: project.web?.nombrePublico || '',
      descripcionPublica: project.web?.descripcionPublica || '',
      fotoUrl: project.web?.fotoUrl || ''
    };
    this.horario = {
      dias: Array.isArray(project.horario?.dias) && project.horario!.dias.length
        ? [...project.horario!.dias]
        : [1, 2, 3, 4, 5],
      horaInicio: project.horario?.horaInicio || '09:00',
      horaFin: project.horario?.horaFin || '18:00',
      partido: !!project.horario?.partido,
      horaInicio2: project.horario?.horaInicio2 || '16:00',
      horaFin2: project.horario?.horaFin2 || '20:00'
    };
    this.ubicacion = project.ubicacion || '';
    this.servicios = Array.isArray(project.servicios) ? [...project.servicios] : [];
  }

  private save() {
    const project = this.projectCtx.getCurrent();
    const projectId = project?._id;
    if (!projectId) {
      this.error = 'No hay proyecto cargado';
      return;
    }

    this.saving = true;
    this.error = '';
    const payload = {
      web: {
        nombrePublico: this.web.nombrePublico.trim(),
        descripcionPublica: this.web.descripcionPublica.trim(),
        fotoUrl: this.web.fotoUrl || ''
      }
    };

    this.projectService.updateProject(projectId, payload).subscribe({
      next: (updated) => {
        this.projectCtx.setProject(updated);
        this.saving = false;
      },
      error: () => {
        this.saving = false;
        this.error = 'No se pudo guardar';
      }
    });
  }
}
