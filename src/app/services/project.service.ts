import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface HorarioHabitual {
  dias: number[]; // 1=Lunes ... 7=Domingo
  horaInicio: string; // HH:mm
  horaFin: string; // HH:mm
  partido?: boolean;
  horaInicio2?: string;
  horaFin2?: string;
}

export interface WebPublica {
  nombrePublico: string;
  descripcionPublica: string;
  fotoUrl?: string; // más adelante
}

export interface ProjectDto {
  _id?: string;
  userId: string;
  name: string;
  sector: string;
  description?: string;
  type?: string;
  enabledTabs?: string[];
  allowedTabs?: string[]; // Permisos del usuario invitado (solo se usa si no es owner)
  ubicacion?: string;
  servicios?: string[];
  horario?: HorarioHabitual;
  web?: WebPublica;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createProject(project: ProjectDto): Observable<ProjectDto> {
    return this.http.post<ProjectDto>(`${this.apiUrl}/projects`, project);
  }

  getProjectsByUser(userId: string): Observable<ProjectDto[]> {
    return this.http.get<ProjectDto[]>(`${this.apiUrl}/projects/user/${userId}`);
  }

  getProjectById(projectId: string): Observable<ProjectDto> {
    return this.http.get<ProjectDto>(`${this.apiUrl}/projects/${projectId}`);
  }

  updateProject(projectId: string, update: Partial<ProjectDto>): Observable<ProjectDto> {
    return this.http.put<ProjectDto>(`${this.apiUrl}/projects/${projectId}`, update);
  }

  deleteProject(projectId: string) {
    return this.http.delete(`${this.apiUrl}/projects/${projectId}`);
  }
}


