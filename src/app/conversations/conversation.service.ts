import { HttpClient, HttpParams } from '@angular/common/http';
import { effect, inject, Injectable } from '@angular/core';
import { Oauth2AuthService } from '../auth/oauth2-auth.service';
import { Subject } from 'rxjs';
import { Conversation, ConversationToCreate} from './model/conversation.model';
import { State } from '../shared/model/state.model';
import { BaseUser, ConnectedUser } from '../shared/model/user.model';
import { createPaginationOption, Pagination } from '../shared/model/request.model';
import { environment } from '../../environments/environment';

import dayjs from 'dayjs';
import { MessagesMarkedAsRead} from './model/message.model';

@Injectable({
  providedIn: 'root'
})
export class ConversationService {

  http = inject(HttpClient);
  oauth2Service = inject(Oauth2AuthService);

  private connectedUser?: ConnectedUser;

  private createNewOrLoadOldConversation$ = new Subject<String>();
  createNewOrLoadOldConversation = this.createNewOrLoadOldConversation$.asObservable();

  private navigateToConversation$ = new Subject<Conversation>();
  navigateToConversation = this.navigateToConversation$.asObservable();

  private create$ = new Subject<State<Conversation>>();
  create = this.create$.asObservable();

  private getAll$ = new Subject<State<Array<Conversation>>>();
  getAll = this.getAll$.asObservable();

  private delete$ = new Subject<State<string>>();
  // delete = this.delete$.asObservable(); // using SSE instead.

  private getOnePublicId$ = new Subject<State<Conversation>>();
  getOnePublicId = this.getOnePublicId$.asObservable();

  private messagesMarkedAsRead$ = new Subject<State<MessagesMarkedAsRead>>();
  messagesMarkedAsRead = this.messagesMarkedAsRead$.asObservable();

  constructor(){
    effect(() => {
      if(this.oauth2Service.fetchUser().status === "OK"
          && this.oauth2Service.fetchUser().value){
          this.connectedUser = this.oauth2Service.fetchUser().value;
      }
    });
  }

  getReceiverMember(conversation: Conversation): BaseUser {
    return conversation.members.find(member => member.publicId !== this.connectedUser?.publicId)!;
  }

  handleCreateNewOrLoadExistingConversation(userPublicId: string){
    this.createNewOrLoadOldConversation$.next(userPublicId);
  }

  handleGetAll(pagination: Pagination): void{
    const params = createPaginationOption(pagination);
    this.http.get<Array<Conversation>>(`${environment.API_URL}/conversations`,{params}).subscribe({
      next: (conversations: Conversation[]) => {
        this.mapDateToDayJsList(conversations);
        this.sortMessageByTime(conversations);
        this.sortConversationByLastMessage(conversations);
        this.getAll$.next(State.builder<Array<Conversation>>().forSuccess(conversations));
      },
      error: error => this.getAll$.next(State.builder<Array<Conversation>>().forError(error))
    })
  }

  handleCreate(conversationToCreate: ConversationToCreate):void{
    this.http.post<Conversation>(`${environment.API_URL}/conversations`,conversationToCreate).subscribe({
      next: (conversation:Conversation) => {
        this.mapDateToDayJs(conversation);
        this.create$.next(State.builder<Conversation>().forSuccess(conversation));
      },
      error: error => this.create$.next(State.builder<Conversation>().forError(error))
    })
  }

  handleDelete(conversationPublicId: string): void{
    const params = new HttpParams().append('conversationPublicId',conversationPublicId);
    this.http.delete<string>(`${environment.API_URL}/conversations`,{params}).subscribe({
      next: (conversationId: string) => this.delete$.next(State.builder<string>().forSuccess(conversationId)),
      error: error => this.delete$.next(State.builder<string>().forError(error))
    })
  }

  handleGetOne(conversationPublicId: string):void{
    const params = new HttpParams().append('conversationPublicId',conversationPublicId);
    this.http.get<Conversation>(`${environment.API_URL}/conversations/get-one-by-public-id`,{params}).subscribe({
      next: conversation => {
        this.mapDateToDayJs(conversation);
        this.getOnePublicId$.next(State.builder<Conversation>().forSuccess(conversation));
      },
      error: error => this.getOnePublicId$.next(State.builder<Conversation>().forError(error))
    })
  }

  handleNavigateToConversation(conversation: Conversation):void{
    this.navigateToConversation$.next(conversation);
  }

  handleMessagesMarkedAsRead(conversationPublicId: string):void{
    const params = new HttpParams().append("conversationPublicId",conversationPublicId);
    
    this.http.post<number>(`${environment.API_URL}/conversations/mark-as-read`,{},{params})
    .subscribe({
      next: (nbMessagesUpdated) => {
        const messagesMarkedAsRead: MessagesMarkedAsRead ={
          conversationPublicId: conversationPublicId,
          nbMessagesUpdated: nbMessagesUpdated
        } 

        this.messagesMarkedAsRead$.next(State.builder<MessagesMarkedAsRead>().forSuccess(messagesMarkedAsRead));
      },
      error: error => this.messagesMarkedAsRead$.next(
        State.builder<MessagesMarkedAsRead>().forError(error))
    })
  } 

  private mapDateToDayJsList(conversations: Array<Conversation>): void {
    conversations.forEach(conversation => this.mapDateToDayJs(conversation));
  }

  private mapDateToDayJs(conversation: Conversation):void {
    if(conversation.messages){
      conversation.messages.forEach(message => message.sendDate = dayjs(message.sendDate));
    }
    
    conversation.members.forEach(member => member.lastSeen = dayjs(member.lastSeen));
  }

  private sortMessageByTime(conversations: Array<Conversation>){
   conversations.forEach(conversation => {
    conversation.messages.sort((messageA,messageB) => {
      return messageA.sendDate!.toDate().getTime() - messageB.sendDate!.toDate().getTime(); // asc ( oldest -> newest)
    })
   })
  }

  sortConversationByLastMessage(conversations: Array<Conversation>):void{
    conversations.sort((conversationA, conversationB) => {
          if(conversationA.messages && conversationB.members
            && conversationA.messages.length !=0 && conversationB.messages.length !=0){
              
              return conversationB.messages[conversationB.messages.length -1].sendDate!.toDate().getTime() 
              - conversationA.messages[conversationA.messages.length - 1].sendDate!.toDate().getTime() // desc ( newest -> oldest)
            }else{
              return 0
            }
        })
  }
}
