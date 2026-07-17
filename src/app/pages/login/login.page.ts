import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonToast
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personOutline,
  lockClosedOutline,
  logInOutline,
  personAddOutline,
  chatbubblesOutline,
  eyeOutline,
  eyeOffOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonIcon,
    IonToast
  ]
})
export class LoginPage implements OnInit {
  username = '';
  password = '';
  isRegisterMode = false;
  showPassword = false;

  // Toast properties
  showToast = false;
  toastMessage = '';
  toastColor = 'danger';

  constructor(private authService: AuthService, private router: Router) {
    addIcons({
      personOutline,
      lockClosedOutline,
      logInOutline,
      personAddOutline,
      chatbubblesOutline,
      eyeOutline,
      eyeOffOutline
    });
  }

  ngOnInit() {
    // Si ya hay un usuario logueado, redirigir a chat
    if (this.authService.getCurrentUser()) {
      this.router.navigate(['/chat']);
    }
  }

  toggleMode() {
    this.isRegisterMode = !this.isRegisterMode;
    this.clearForm();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  clearForm() {
    this.username = '';
    this.password = '';
  }

  onSubmit() {
    if (!this.username.trim() || !this.password.trim()) {
      this.presentToast('Por favor completa todos los campos.', 'warning');
      return;
    }

    if (this.isRegisterMode) {
      this.handleRegister();
    } else {
      this.handleLogin();
    }
  }

  private handleLogin() {
    const result = this.authService.login(this.username, this.password);
    if (result.success) {
      this.presentToast(result.message, 'success');
      setTimeout(() => {
        this.router.navigate(['/chat']);
      }, 800);
    } else {
      this.presentToast(result.message, 'danger');
    }
  }

  private handleRegister() {
    if (this.password.length < 4) {
      this.presentToast('La contraseña debe tener al menos 4 caracteres.', 'warning');
      return;
    }

    const result = this.authService.register(this.username, this.password);
    if (result.success) {
      this.presentToast('Cuenta creada e inicio de sesión exitoso.', 'success');
      setTimeout(() => {
        this.router.navigate(['/chat']);
      }, 800);
    } else {
      this.presentToast(result.message, 'danger');
    }
  }

  private presentToast(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }
}
