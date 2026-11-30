import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AgentProfile, emptyAgentProfile } from './agent-profile.model';
import { AgentProfileService } from './agent-profile.service';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agent-dashboard.component.html',
  styleUrl: './agent-dashboard.component.scss'
})
export class AgentDashboardComponent implements OnInit {
  profile: AgentProfile = emptyAgentProfile('loading');
  loading = true;
  saving = false;
  saved = false;
  error = '';
  userLabel = '';

  constructor(
    private agentProfiles: AgentProfileService,
    private auth: AuthService,
    private router: Router
  ) {}

  async ngOnInit() {
    const user = this.auth.getCurrentUser();
    this.userLabel = user?.displayName || user?.email || 'Cuenta';
    this.loading = true;
    this.profile = await this.agentProfiles.loadMine();
    this.loading = false;
  }

  onSlugChange(value: string) {
    this.profile.slug = this.agentProfiles.normalizeSlug(value);
    this.saved = false;
  }

  markDirty() {
    this.saved = false;
    this.error = '';
  }

  addListing() {
    this.profile = this.agentProfiles.addListing(this.profile);
    this.markDirty();
  }

  removeListing(id: string) {
    this.profile = this.agentProfiles.removeListing(this.profile, id);
    this.markDirty();
  }

  async save() {
    if (this.saving) return;
    this.saving = true;
    this.error = '';
    const result = await this.agentProfiles.save(this.profile);
    this.saving = false;

    if (!result.ok) {
      this.error = result.error;
      this.saved = false;
      return;
    }

    this.profile = result.profile;
    this.saved = true;
  }

  async openPublic() {
    await this.save();
    if (this.error) return;
    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/u', this.profile.slug])
    );
    window.open(url, '_blank');
  }

  logout() {
    this.auth.logout();
  }
}
