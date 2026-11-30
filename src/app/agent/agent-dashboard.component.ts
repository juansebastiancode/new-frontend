import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AgentProfile } from './agent-profile.model';
import { AgentProfileService } from './agent-profile.service';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agent-dashboard.component.html',
  styleUrl: './agent-dashboard.component.scss'
})
export class AgentDashboardComponent implements OnInit {
  profile!: AgentProfile;
  saved = false;
  error = '';
  userLabel = '';

  constructor(
    private agentProfiles: AgentProfileService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    const user = this.auth.getCurrentUser();
    this.userLabel = user?.displayName || user?.email || 'Cuenta';
    this.profile = this.agentProfiles.loadMine();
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

  save() {
    const result = this.agentProfiles.save(this.profile);
    if (!result.ok) {
      this.error = result.error;
      this.saved = false;
      return;
    }
    this.profile = this.agentProfiles.loadMine();
    this.error = '';
    this.saved = true;
  }

  openPublic() {
    this.save();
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
