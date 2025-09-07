import { Component, effect, ElementRef, inject, OnInit, viewChild } from '@angular/core';
import { Conversation } from '../conversations/model/conversation.model';
import { ConversationService } from '../conversations/conversation.service';
import { SseService } from './service/sse.service';
import { Oauth2AuthService } from '../auth/oauth2-auth.service';
import { ConnectedUser } from '../shared/model/user.model';
import { Message } from '../conversations/model/message.model';
import { filter, map, timer } from 'rxjs';
import dayjs from 'dayjs';
import { DatePipe, UpperCasePipe } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { SendStateDisplayComponent } from "./send-state-display/send-state-display.component";

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [UpperCasePipe, DatePipe, FaIconComponent, SendStateDisplayComponent],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss'
})
export class MessagesComponent implements OnInit {

  conversationService = inject(ConversationService);
  sseService = inject(SseService);
  oauth2Service = inject(Oauth2AuthService);
  
  // access to template variable in templalte using viewChild function (return a signal)   
  messagesElement = viewChild.required<ElementRef>('messages');
  
  private connectedUser?:ConnectedUser ;
  
  conversation?: Conversation;
  messagesByDate = new Map<string,Array<Message>>();
  
  // user send a message we want to scroll to the bottom of window.
  hasInitBottomScroll: boolean = false;

  constructor(){
    this.fetchConnectedUser();
  }

  ngOnInit(): void {
    this.listenToNavigateToConversation();
    this.listenToMarkAsRead();
    
    this.listenToNewMessageSSE();
    this.listenToDeleteConversationSSE();
  }

  isMessageFromContact(senderId: string):boolean{
    return this.connectedUser?.publicId !== senderId;
  }

  onClickFile(message: Message): void{
    if(message.type !== "TEXT"){
      const downloadLink: HTMLAnchorElement = document.createElement("a");
      const fileName = `attachment.${message.mimeType?.split('/')[1]}`;

      downloadLink.href = `data:${message.mimeType};base64,${message.mediaContent}`;
      downloadLink.download = fileName;
      downloadLink.click();
    }
  }

  private fetchConnectedUser(){
    effect(() => {
      this.connectedUser = this.oauth2Service.fetchUser().value;
    })
  }

  private listenToNavigateToConversation(){
    this.conversationService.navigateToConversation.subscribe(
      conversation => {
        this.conversation = conversation;
        
        this.organizeMessageByDate();
        this.triggerScroll();
      }
    )
  }

  private listenToNewMessageSSE(): void{
    this.sseService.receiveNewMessageSSE
    .pipe(
      filter(newMessage => this.conversation?.publicId === newMessage.conversationId)
    )
    .subscribe(
      newMessage => {
        this.pushMessageWithKey(newMessage,"Today");

        this.triggerScroll();
        this.conversationService.handleMessagesMarkedAsRead(this.conversation?.publicId!);

      }
    )
  }

  private listenToDeleteConversationSSE():void {
    this.sseService.deleteConversationSSE
    .pipe(
      filter(conversationIdDeleted => conversationIdDeleted === this.conversation?.publicId)
    )
    .subscribe(() => this.conversation = undefined
    )
  }

  private listenToMarkAsRead(): void{
    this.conversationService.messagesMarkedAsRead.subscribe(
      messagesMarkedAsReadState => {
        debugger
        if(messagesMarkedAsReadState.status === "OK" && messagesMarkedAsReadState.value ){
          this.updateMessageSendState(messagesMarkedAsReadState.value.nbMessagesUpdated);
        }
      }
    )
  }

  private organizeMessageByDate(){
    this.messagesByDate = new Map<string, Array<Message>>();

    for(let message of this.conversation!.messages){
      if(message.sendDate){
        if(message.sendDate.isSame(dayjs(),"day")){

          this.pushMessageWithKey(message,"Today");
        }else if(message.sendDate.isSame(dayjs().subtract(1,"day"),"day")){
          
          this.pushMessageWithKey(message,"Yesterday");
        }else{
          
          this.pushMessageWithKey(message,message.sendDate.format("DD/MM/YYYY"))
        }
      }
    }
  }

  private pushMessageWithKey(message: Message, key: string){
    if(this.messagesByDate.has(key)){
      this.messagesByDate.get(key)?.push(message);
    }else{
      const messages = new Array<Message>();
      messages.push(message);

      this.messagesByDate.set(key,messages);
    }
  }

  private triggerScroll(){
    this.hasInitBottomScroll = false; 
    timer(1).subscribe(() => this.scrollToBottom())
  }

  private scrollToBottom(){
    if(this.messagesElement() && !this.hasInitBottomScroll){
      this.messagesElement().nativeElement.scrollTop = this.messagesElement().nativeElement.scrollHeight;
      this.hasInitBottomScroll =true;
    }
  }

  private updateMessageSendState(nbMessagesUpdated: number){
    const messagesInReceivedState = this.conversation?.messages.filter(message => message.state === "RECEIVED");

    if(messagesInReceivedState && nbMessagesUpdated === messagesInReceivedState.length){
      debugger;
      // update messages in current conversation.
      messagesInReceivedState.forEach(message => message.state ="READ");
      
      // update messages in messagesByDate.
      // entry: [string,Message[]] 
      for(let [date,messages] of this.messagesByDate.entries()){
        for(const messageToUpdate of messages){
          debugger;
          if(messageToUpdate.state === "RECEIVED"){
            messageToUpdate.state = "READ";
          }
        }
      }
    }

  }














}
