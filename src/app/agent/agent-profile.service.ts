import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AgentListing, AgentProfile, emptyAgentProfile } from './agent-profile.model';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AgentProfileService {
  private apiUrl = environment.apiUrl;
  private profileSubject = new BehaviorSubject<AgentProfile | null>(null);
  profile$ = this.profileSubject.asObservable();

  constructor(
    private auth: AuthService,
    private http: HttpClient
  ) {}

  private ownerKey(): string {
    const user = this.auth.getCurrentUser();
    return user?.uid || user?.email || 'anonymous';
  }

  private ownerEmail(): string {
    return this.auth.getCurrentUser()?.email || '';
  }

  private seedName(): string {
    const user = this.auth.getCurrentUser();
    return user?.displayName || user?.email?.split('@')[0] || '';
  }

  async loadMine(): Promise<AgentProfile> {
    const key = this.ownerKey();
    try {
      const res: any = await firstValueFrom(
        this.http.get(`${this.apiUrl}/agents/me/${encodeURIComponent(key)}`)
      );
      const profile = res?.profile as AgentProfile;
      this.profileSubject.next(profile);
      return profile;
    } catch (err: any) {
      if (err?.status !== 404) {
        console.error('Error cargando perfil agente:', err);
      }
      const profile = emptyAgentProfile(key, this.seedName(), this.ownerEmail());
      const user = this.auth.getCurrentUser();
      if (user?.photoURL) profile.photoUrl = user.photoURL;
      this.profileSubject.next(profile);
      return profile;
    }
  }

  async getBySlug(slug: string): Promise<AgentProfile | null> {
    try {
      const res: any = await firstValueFrom(
        this.http.get(`${this.apiUrl}/agents/public/${encodeURIComponent(slug)}`)
      );
      return (res?.profile as AgentProfile) || null;
    } catch {
      return null;
    }
  }

  async save(profile: AgentProfile): Promise<{ ok: true; profile: AgentProfile } | { ok: false; error: string }> {
    const key = this.ownerKey();
    const slug = this.normalizeSlug(profile.slug);
    if (!slug) return { ok: false, error: 'La URL pública no puede estar vacía.' };
    if (!profile.displayName.trim()) {
      return { ok: false, error: 'El nombre es obligatorio.' };
    }

    const payload = {
      ownerKey: key,
      ownerEmail: this.ownerEmail(),
      slug,
      displayName: profile.displayName.trim(),
      role: profile.role.trim() || 'Agente inmobiliario',
      zone: profile.zone.trim(),
      specialty: profile.specialty.trim(),
      bio: profile.bio.trim(),
      phone: profile.phone.trim(),
      photoUrl: profile.photoUrl.trim(),
      coverUrl: profile.coverUrl.trim(),
      listings: (profile.listings || []).map((l) => ({
        id: l.id,
        title: l.title.trim(),
        details: l.details.trim(),
        price: l.price.trim()
      }))
    };

    try {
      const res: any = await firstValueFrom(
        this.http.put(`${this.apiUrl}/agents/me`, payload)
      );
      const saved = res?.profile as AgentProfile;
      this.profileSubject.next(saved);
      return { ok: true, profile: saved };
    } catch (err: any) {
      const msg =
        err?.error?.error ||
        err?.message ||
        'No se pudo guardar el perfil';
      return { ok: false, error: msg };
    }
  }

  addListing(profile: AgentProfile): AgentProfile {
    const listing: AgentListing = {
      id: crypto.randomUUID(),
      title: '',
      details: '',
      price: ''
    };
    return { ...profile, listings: [...profile.listings, listing] };
  }

  removeListing(profile: AgentProfile, id: string): AgentProfile {
    return { ...profile, listings: profile.listings.filter((l) => l.id !== id) };
  }

  normalizeSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
  }
}
