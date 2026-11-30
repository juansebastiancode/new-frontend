/**
 * LEGACY — flujo antiguo de entrada al workspace/proyecto.
 * Aislado: no forma parte del producto de perfiles inmobiliarios.
 * Ruta: /legacy
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkspaceService } from '../services/workspace.service';

@Component({
  selector: 'app-legacy-boot',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="boot">
      <div class="spinner"></div>
      <p>Entrando al proyecto (legacy)...</p>
    </div>
  `,
  styles: [`
    .boot {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      background: #fff;
      color: #6b7280;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .spinner {
      width: 28px;
      height: 28px;
      border: 3px solid #e5e7eb;
      border-top-color: #111;
      border-radius: 50%;
      animation: spin .7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    p { margin: 0; font-size: 14px; }
  `]
})
export class LegacyBootComponent implements OnInit {
  constructor(private workspace: WorkspaceService) {}

  ngOnInit() {
    this.workspace.enterUserProject();
  }
}
