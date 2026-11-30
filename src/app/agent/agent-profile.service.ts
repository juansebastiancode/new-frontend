import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AgentListing, AgentProfile, emptyAgentProfile } from './agent-profile.model';
import { AuthService } from '../services/auth.service';

const STORAGE_KEY = 'agentProfiles.v1';

@Injectable({ providedIn: 'root' })
export class AgentProfileService {
  private profileSubject = new BehaviorSubject<AgentProfile | null>(null);
  profile$ = this.profileSubject.asObservable();

  constructor(private auth: AuthService) {}

  private readAll(): Record<string, AgentProfile> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private writeAll(map: Record<string, AgentProfile>) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  }

  private ownerKey(): string {
    const user = this.auth.getCurrentUser();
    return user?.uid || user?.email || 'anonymous';
  }

  private seedName(): string {
    const user = this.auth.getCurrentUser();
    return user?.displayName || user?.email?.split('@')[0] || '';
  }

  loadMine(): AgentProfile {
    const key = this.ownerKey();
    const all = this.readAll();
    let profile = Object.values(all).find((p) => p.ownerKey === key);

    if (!profile) {
      profile = emptyAgentProfile(key, this.seedName());
      const user = this.auth.getCurrentUser();
      if (user?.photoURL) profile.photoUrl = user.photoURL;
      all[profile.slug] = profile;
      this.writeAll(all);
    }

    this.profileSubject.next(profile);
    return profile;
  }

  getBySlug(slug: string): AgentProfile | null {
    const all = this.readAll();
    return all[slug.toLowerCase()] || null;
  }

  save(profile: AgentProfile): { ok: true } | { ok: false; error: string } {
    const key = this.ownerKey();
    const slug = this.normalizeSlug(profile.slug);
    if (!slug) return { ok: false, error: 'La URL pública no puede estar vacía.' };
    if (!profile.displayName.trim()) {
      return { ok: false, error: 'El nombre es obligatorio.' };
    }

    const all = this.readAll();
    const taken = all[slug];
    if (taken && taken.ownerKey !== key) {
      return { ok: false, error: 'Esa URL pública ya está en uso.' };
    }

    // Quitar slugs antiguos del mismo owner
    for (const [s, p] of Object.entries(all)) {
      if (p.ownerKey === key && s !== slug) delete all[s];
    }

    const next: AgentProfile = {
      ...profile,
      ownerKey: key,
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
        ...l,
        title: l.title.trim(),
        details: l.details.trim(),
        price: l.price.trim()
      })),
      updatedAt: new Date().toISOString()
    };

    all[slug] = next;
    this.writeAll(all);
    this.profileSubject.next(next);
    return { ok: true };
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
