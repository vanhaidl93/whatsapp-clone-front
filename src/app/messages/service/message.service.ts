import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { State } from '../../shared/model/state.model';
import { Message } from '../../conversations/model/message.model';
import { environment } from '../../../environments/environment';
import { BaseUser } from '../../shared/model/user.model';

@Injectable({
  providedIn: 'root'
})
export class MessageService {

  http = inject(HttpClient);

  private send$ = new Subject<State<void>>();
  // send = this.send$.asObservable();

  handleSend(newMessage: Message): void{
    const formData = new FormData();
    formData.append("file",newMessage.mediaContent!);

    // clone and set null mediaContent
    const clone = structuredClone(newMessage);
    clone.mediaContent= undefined;
    formData.append("dto", JSON.stringify(clone));

    this.http.post<Message>(`${environment.API_URL}/messages/send`,formData)
    .subscribe({
      next: (message) => this.send$.next(State.builder<void>().forSuccessEmpty()),
      error: error => this.send$.next(State.builder<void>().forError(error))
    })
  }

  extractSender(usersInConversation: Array<BaseUser>, senderId: string): BaseUser | null{
    const senderIndex = usersInConversation.findIndex(user => user.publicId === senderId);
    
    if(senderIndex !== -1){
      return usersInConversation[senderIndex]; 
    }else{
      return null;
    }
  }

}
