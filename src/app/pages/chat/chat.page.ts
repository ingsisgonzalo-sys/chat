import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonAvatar,
  IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  paperPlaneOutline,
  logOutOutline,
  searchOutline,
  chatbubblesOutline,
  chevronBackOutline
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { ChatService, Message } from '../../services/chat.service';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.page.html',
  styleUrls: ['./chat.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonAvatar,
    IonLabel
  ]
})
export class ChatPage implements OnInit, OnDestroy {
  @ViewChild('chatContent', { static: false }) chatContent!: IonContent;
  
  currentUser: User | null = null;
  users: User[] = [];
  selectedUser: User | null = null;
  messages: Message[] = [];
  newMessageText = '';
  searchQuery = '';
  isTyping = false;
  
  // Para vista móvil: controla si mostramos la lista de chats o la conversación abierta
  showConversationMobile = false;

  private messagesSub!: Subscription;
  private typingSub!: Subscription;

  constructor(
    private authService: AuthService,
    private chatService: ChatService,
    private router: Router
  ) {
    addIcons({
      paperPlaneOutline,
      logOutOutline,
      searchOutline,
      chatbubblesOutline,
      chevronBackOutline
    });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadUsers();

    // Suscribirse a mensajes
    this.messagesSub = this.chatService.messages$.subscribe(msgs => {
      this.messages = msgs;
      this.scrollToBottom();
    });

    // Suscribirse al estado de escritura del bot
    this.typingSub = this.chatService.isTyping$.subscribe(typing => {
      this.isTyping = typing;
      if (typing) {
        this.scrollToBottom();
      }
    });

    // Seleccionar por defecto el primer usuario en línea (ej. el bot Antigravity AI)
    const defaultContact = this.users.find(u => u.id === 'bot_antigravity') || this.users[0];
    if (defaultContact) {
      this.selectUser(defaultContact);
    }
  }

  ngOnDestroy() {
    if (this.messagesSub) this.messagesSub.unsubscribe();
    if (this.typingSub) this.typingSub.unsubscribe();
  }

  loadUsers() {
    const allUsers = this.authService.getRegisteredUsers();
    // Excluir al usuario logueado actualmente
    this.users = allUsers.filter(u => u.id !== this.currentUser?.id);
  }

  get filteredUsers(): User[] {
    if (!this.searchQuery.trim()) {
      return this.users;
    }
    const q = this.searchQuery.toLowerCase();
    return this.users.filter(u => u.username.toLowerCase().includes(q));
  }

  selectUser(user: User) {
    this.selectedUser = user;
    if (this.currentUser) {
      this.chatService.loadConversation(this.currentUser.id, user.id);
    }
    this.showConversationMobile = true;
    this.scrollToBottom(300);
  }

  sendMessage() {
    if (!this.newMessageText.trim() || !this.currentUser || !this.selectedUser) {
      return;
    }

    this.chatService.sendMessage(
      this.currentUser.id,
      this.selectedUser.id,
      this.newMessageText
    );
    this.newMessageText = '';
    this.scrollToBottom(200);
  }

  onTextareaKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  goBackToList() {
    this.showConversationMobile = false;
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  scrollToBottom(delayTime = 100) {
    setTimeout(() => {
      if (this.chatContent) {
        this.chatContent.scrollToBottom(300);
      }
    }, delayTime);
  }

  formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
