import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  errorMessage = '';
  loading = false;

  constructor(private authService: AuthService) {}

  async signupWithGoogle() {
    if (this.loading) return;
    this.loading = true;
    this.errorMessage = '';
    try {
      await this.authService.signupWithGoogle();
    } catch (error: any) {
      const code = error?.code || error?.error?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        this.errorMessage = '';
        return;
      }
      this.errorMessage = error?.message || 'Error durante la autenticación';
    } finally {
      this.loading = false;
    }
  }
}
