import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AgentProfile } from './agent-profile.model';
import { AgentProfileService } from './agent-profile.service';

@Component({
  selector: 'app-agent-public',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './agent-public.component.html',
  styleUrl: './agent-public.component.scss'
})
export class AgentPublicComponent implements OnInit {
  profile: AgentProfile | null = null;
  loading = true;
  missing = false;
  whatsappHref = '';

  constructor(
    private route: ActivatedRoute,
    private agentProfiles: AgentProfileService
  ) {}

  async ngOnInit() {
    const slug = this.route.snapshot.paramMap.get('slug') || '';
    this.loading = true;
    this.profile = await this.agentProfiles.getBySlug(slug);
    this.loading = false;
    this.missing = !this.profile;
    const digits = (this.profile?.phone || '').replace(/\D/g, '');
    this.whatsappHref = digits ? `https://wa.me/${digits}` : '';
  }
}
