import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, delay, of } from 'rxjs';
import { User, AuthService } from './auth.service';

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private messagesSubject = new BehaviorSubject<Message[]>([]);
  public messages$: Observable<Message[]> = this.messagesSubject.asObservable();

  // Indica si el usuario de la conversación activa está "escribiendo" (simulado para los bots)
  private isTypingSubject = new BehaviorSubject<boolean>(false);
  public isTyping$: Observable<boolean> = this.isTypingSubject.asObservable();

  private readonly MESSAGES_KEY = 'chat_all_messages';

  // Bots predefinidos para hacer interactivo el chat si no hay otros usuarios registrados
  private readonly BOTS: User[] = [
    {
      id: 'bot_antigravity',
      username: 'Antigravity AI',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=antigravity&backgroundColor=673ab7',
      isOnline: true
    },
    {
      id: 'bot_ionic_support',
      username: 'Soporte Ionic',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=ionic&backgroundColor=00bcd4',
      isOnline: true
    },
    {
      id: 'bot_angular_dev',
      username: 'Lina Angular',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=lina&backgroundColor=e91e63',
      isOnline: false
    }
  ];

  constructor(private authService: AuthService) {
    this.ensureBotsRegistered();
  }

  // Registra los bots en la lista de usuarios registrados de localStorage si no existen
  private ensureBotsRegistered() {
    const registeredUsers = this.authService.getRegisteredUsers();
    let updated = false;

    this.BOTS.forEach(bot => {
      const exists = registeredUsers.some(u => u.id === bot.id);
      if (!exists) {
        registeredUsers.push(bot);
        updated = true;
      }
    });

    if (updated) {
      localStorage.setItem('chat_users', JSON.stringify(registeredUsers));
    }
  }

  // Obtiene los mensajes almacenados
  private getAllMessages(): Message[] {
    const data = localStorage.getItem(this.MESSAGES_KEY);
    if (!data) return [];
    try {
      return JSON.parse(data) as Message[];
    } catch (e) {
      console.error('Error al parsear mensajes', e);
      return [];
    }
  }

  // Guarda la lista de mensajes en localStorage
  private saveAllMessages(messages: Message[]) {
    localStorage.setItem(this.MESSAGES_KEY, JSON.stringify(messages));
  }

  // Obtiene la conversación de chat entre dos usuarios
  public getConversation(user1Id: string, user2Id: string): Message[] {
    const all = this.getAllMessages();
    const conversation = all.filter(
      m =>
        (m.senderId === user1Id && m.receiverId === user2Id) ||
        (m.senderId === user2Id && m.receiverId === user1Id)
    );
    // Ordenar por marca de tiempo
    return conversation.sort((a, b) => a.timestamp - b.timestamp);
  }

  // Carga y publica la conversación actual
  public loadConversation(user1Id: string, user2Id: string) {
    const conversation = this.getConversation(user1Id, user2Id);
    this.messagesSubject.next(conversation);
  }

  // Envía un mensaje
  public sendMessage(senderId: string, receiverId: string, content: string): Message {
    const newMessage: Message = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      senderId,
      receiverId,
      content: content.trim(),
      timestamp: Date.now()
    };

    const all = this.getAllMessages();
    all.push(newMessage);
    this.saveAllMessages(all);

    // Recargar la conversación actual en el flujo reactivo
    this.loadConversation(senderId, receiverId);

    // Si el receptor es un Bot, simular su respuesta
    if (receiverId.startsWith('bot_')) {
      this.triggerBotResponse(receiverId, senderId, content);
    }

    return newMessage;
  }

  // Simulación de respuesta del Bot
  private triggerBotResponse(botId: string, userId: string, userMessage: string) {
    // Iniciar indicador "escribiendo..."
    this.isTypingSubject.next(true);

    // Determinar la respuesta del Bot
    let responseText = '';
    const cleanMsg = userMessage.toLowerCase().trim();

    if (botId === 'bot_antigravity') {
      if (cleanMsg.includes('hola') || cleanMsg.includes('buen')) {
        responseText = '¡Hola! Soy Antigravity AI, tu asistente virtual inteligente. ¿En qué te puedo ayudar hoy?';
      } else if (cleanMsg.includes('angular') || cleanMsg.includes('ionic')) {
        responseText = '¡Una excelente combinación! Angular provee una estructura robusta y Ionic te da componentes UI nativos y modernos. Juntos hacen maravillas en la web.';
      } else if (cleanMsg.includes('creador') || cleanMsg.includes('quien eres')) {
        responseText = 'Soy Antigravity, un poderoso asistente de IA diseñado por el equipo de Google DeepMind para desarrollo avanzado.';
      } else if (cleanMsg.includes('clima') || cleanMsg.includes('tiempo')) {
        responseText = 'El clima digital hoy es perfecto para programar. 🚀 ¿Estás construyendo algo asombroso?';
      } else {
        responseText = `Entiendo perfectamente lo que me dices: "${userMessage}". Como IA, estoy fascinada por nuestra conversación. ¡Sigamos charlando sobre desarrollo!`;
      }
    } else if (botId === 'bot_ionic_support') {
      if (cleanMsg.includes('hola') || cleanMsg.includes('ayuda')) {
        responseText = '¡Hola! Bienvenido al canal de Soporte de Ionic. ¿Tienes alguna pregunta sobre componentes, navegación o despliegue?';
      } else if (cleanMsg.includes('componente') || cleanMsg.includes('ui')) {
        responseText = 'Ionic cuenta con más de 80 componentes web listos para usar como ion-card, ion-button, ion-modal y ion-grid. Son responsivos y adaptados a iOS/Android.';
      } else if (cleanMsg.includes('error') || cleanMsg.includes('falla')) {
        responseText = 'Lamento escuchar eso. Prueba limpiando la caché (`npm cache clean --force`), borrando `node_modules` y reinstalando con `npm install`. ¿Qué error te aparece en consola?';
      } else {
        responseText = 'Gracias por contactar al Soporte de Ionic. Estamos comprometidos con ayudarte a crear aplicaciones híbridas espectaculares. ¿Hay algo más en lo que pueda guiarte?';
      }
    }

    // Retardo aleatorio para simular que escribe (entre 1.5 y 3 segundos)
    const typingTime = 1500 + Math.random() * 1500;

    setTimeout(() => {
      const botMessage: Message = {
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
        senderId: botId,
        receiverId: userId,
        content: responseText,
        timestamp: Date.now()
      };

      const all = this.getAllMessages();
      all.push(botMessage);
      this.saveAllMessages(all);

      // Desactivar el indicador "escribiendo..." y refrescar la conversación
      this.isTypingSubject.next(false);
      this.loadConversation(userId, botId);
    }, typingTime);
  }
}
