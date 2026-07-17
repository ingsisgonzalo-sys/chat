import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface User {
  id: string;
  username: string;
  avatar: string;
  isOnline: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  private readonly USERS_KEY = 'chat_users';
  private readonly SESSION_KEY = 'chat_current_user';

  constructor() {
    this.loadSession();
  }

  // Carga la sesión activa desde localStorage si existe
  private loadSession() {
    const sessionData = localStorage.getItem(this.SESSION_KEY);
    if (sessionData) {
      try {
        const user = JSON.parse(sessionData) as User;
        // Al cargar la sesión, nos aseguramos de que el usuario esté marcado como online
        user.isOnline = true;
        this.currentUserSubject.next(user);
        this.updateUserOnlineStatus(user.username, true);
      } catch (e) {
        console.error('Error al parsear la sesión de usuario', e);
        localStorage.removeItem(this.SESSION_KEY);
      }
    }
  }

  // Obtiene el usuario actual de forma sincrónica
  public getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Obtiene todos los usuarios registrados
  public getRegisteredUsers(): User[] {
    const usersData = localStorage.getItem(this.USERS_KEY);
    if (!usersData) {
      return [];
    }
    try {
      return JSON.parse(usersData) as User[];
    } catch (e) {
      console.error('Error al obtener usuarios registrados', e);
      return [];
    }
  }

  // Registra un nuevo usuario
  public register(username: string, password: string): { success: boolean; message: string; user?: User } {
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername || !password.trim()) {
      return { success: false, message: 'Usuario y contraseña son requeridos.' };
    }

    const users = this.getRegisteredUsers();
    // Validar si ya existe un usuario con ese nombre (case insensitive)
    const exists = users.some(u => u.username.toLowerCase() === normalizedUsername);
    if (exists) {
      return { success: false, message: 'El nombre de usuario ya está registrado.' };
    }

    // Generar un avatar simple usando dados/iniciales o un servicio gratuito de avatares
    const initials = username.trim().substring(0, 2).toUpperCase();
    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}&backgroundColor=b39ddb,80deea,ffab91,a5d6a7,fff59d`;

    const newUser: User = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      username: username.trim(),
      avatar: avatarUrl,
      isOnline: true
    };

    // Guardar contraseña cifrada de manera muy simple para simulacro (en un entorno real esto se haría en el backend)
    // Para simplificar, guardaremos el par de usuario y contraseña en localStorage
    const authDataKey = `auth_data_${newUser.id}`;
    localStorage.setItem(authDataKey, password); // Solo con fines de prototipo local

    users.push(newUser);
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));

    // Iniciar sesión automáticamente
    this.loginSession(newUser);

    return { success: true, message: 'Registro exitoso.', user: newUser };
  }

  // Inicia sesión
  public login(username: string, password: string): { success: boolean; message: string; user?: User } {
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername || !password.trim()) {
      return { success: false, message: 'Usuario y contraseña son requeridos.' };
    }

    const users = this.getRegisteredUsers();
    const user = users.find(u => u.username.toLowerCase() === normalizedUsername);
    if (!user) {
      return { success: false, message: 'El usuario no existe. Regístrate primero.' };
    }

    const authDataKey = `auth_data_${user.id}`;
    const storedPassword = localStorage.getItem(authDataKey);
    if (storedPassword !== password) {
      return { success: false, message: 'Contraseña incorrecta.' };
    }

    // Iniciar sesión
    user.isOnline = true;
    this.loginSession(user);
    this.updateUserOnlineStatus(user.username, true);

    return { success: true, message: 'Inicio de sesión exitoso.', user };
  }

  // Establece la sesión activa
  private loginSession(user: User) {
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  // Cierra la sesión
  public logout() {
    const user = this.getCurrentUser();
    if (user) {
      this.updateUserOnlineStatus(user.username, false);
    }
    localStorage.removeItem(this.SESSION_KEY);
    this.currentUserSubject.next(null);
  }

  // Actualiza el estado online/offline de un usuario en el almacenamiento local
  private updateUserOnlineStatus(username: string, isOnline: boolean) {
    const users = this.getRegisteredUsers();
    const updatedUsers = users.map(u => {
      if (u.username.toLowerCase() === username.toLowerCase()) {
        return { ...u, isOnline };
      }
      return u;
    });
    localStorage.setItem(this.USERS_KEY, JSON.stringify(updatedUsers));
  }
}
