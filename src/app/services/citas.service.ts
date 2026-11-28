import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CitaCliente {
  _id: string;
  nombre: string;
  email?: string;
  telefono?: string;
}

export interface CitaDto {
  _id?: string;
  projectId: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  cliente: string | CitaCliente;
  tipo: string;
  eliminado?: boolean;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CitasService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createCita(cita: Partial<CitaDto>): Observable<any> {
    return this.http.post(`${this.apiUrl}/citas`, cita);
  }

  getCitas(projectId?: string, fecha?: string): Observable<CitaDto[]> {
    const params: string[] = [];
    if (projectId) params.push(`projectId=${projectId}`);
    if (fecha) params.push(`fecha=${fecha}`);
    const query = params.length ? `?${params.join('&')}` : '';
    return this.http.get<CitaDto[]>(`${this.apiUrl}/citas${query}`);
  }

  updateCita(id: string, cita: Partial<CitaDto>): Observable<any> {
    return this.http.put(`${this.apiUrl}/citas/${id}`, cita);
  }

  deleteCita(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/citas/${id}`);
  }
}
