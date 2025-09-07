import { Component, effect, inject, OnDestroy, OnInit } from '@angular/core';
import { ConversationService } from './conversation.service';
import { ToastService } from '../shared/toast/toast.service';
import { Oauth2AuthService } from '../auth/oauth2-auth.service';
import { Conversation, ConversationToCreate } from './model/conversation.model';
import { Subscription } from 'rxjs';
import { ConnectedUser } from '../shared/model/user.model';
import { State } from '../shared/model/state.model';
import { NewConversationComponent } from '../layout/navbar/new-conversation/new-conversation.component';
import { ConversationComponent } from "./conversation/conversation.component";
import { SseService } from '../messages/service/sse.service';
import { Message } from './model/message.model';
import { MessageService } from '../messages/service/message.service';

@Component({
  selector: 'app-conversations',
  standalone: true,
  imports: [ConversationComponent],
  templateUrl: './conversations.component.html',
  styleUrl: './conversations.component.scss'
})
export class ConversationsComponent implements OnInit, OnDestroy{

  conversationService = inject(ConversationService);
  toastService = inject(ToastService);
  oauth2Service = inject(Oauth2AuthService);
  sseService = inject(SseService);
  messageService = inject(MessageService);

  conversations = new Array<Conversation>();
  selectedConversation?: Conversation;
  connectedUser?: ConnectedUser
  
  private createAndLoadConversationSub?: Subscription;
  private createSub?: Subscription;
  private getAllSub?: Subscription;
  private deleteSub?: Subscription;
  private getOneByPublicIdSub?: Subscription;

  private deleteConversationSSESub?: Subscription;
  private newMessageSSESub?: Subscription;
  private conversationViewedSSESub?: Subscription;

  constructor(){
    this.fetchConnectedUser();
  }

  ngOnInit(): void {
    this.listenToGetAllConversation();
    this.listenToGetOneByPublicId();
    this.listenToConversationCreated(); 
    this.listenToCreateNewOrLoadOldConversation();

    this.listenToSSEDeleteConversation();
    this.listenToSSENewMessage()
    this.listenToSSEconversationViewed();

  }

  ngOnDestroy(): void {
    if(this.createAndLoadConversationSub){
      this.createAndLoadConversationSub.unsubscribe();
    }

    if(this.createSub){
      this.createSub.unsubscribe();
    }

    if(this.getAllSub){
      this.getAllSub.unsubscribe();
    }

    if(this.deleteSub){
      this.deleteSub.unsubscribe();
    }

    if(this.getOneByPublicIdSub){
      this.getOneByPublicIdSub.unsubscribe();
    }

    if(this.deleteConversationSSESub){
      this.deleteConversationSSESub.unsubscribe();
    }

    if(this.newMessageSSESub){
      this.newMessageSSESub.unsubscribe();
    }

    if(this.conversationViewedSSESub){
      this.conversationViewedSSESub.unsubscribe();
    }

  }

  onDeletedConversation(conversation: Conversation){
    this.conversationService.handleDelete(conversation.publicId)
  }

  onSelectedConversation(conversation: Conversation){
    if(this.selectedConversation){
      this.selectedConversation.active = false;
    }
    this.selectedConversation = conversation; 
    this.selectedConversation.active = true;

    this.conversationService.handleMessagesMarkedAsRead(conversation.publicId);
    this.conversationService.handleNavigateToConversation(conversation);
  }

  private fetchConnectedUser(){
    effect(()=> {
      const connectedUserState  = this.oauth2Service.fetchUser();
      if(connectedUserState.status === "OK" 
        && connectedUserState.value?.email !==this.oauth2Service.notConnected){
          this.connectedUser = connectedUserState.value;

          // fetch all conversations after the user is authenticated
          this.conversationService.handleGetAll({page:0,size:20,sort:[]})
        }
    })
  }

  private listenToGetAllConversation(){
    this.getAllSub = this.conversationService.getAll.subscribe(
      conversationsState => {
        if(conversationsState.status === "OK" && conversationsState.value){
          this.conversations = conversationsState.value;
        }else{
          this.toastService.show("Error occured when fetching conversations","DANGER")
        }
      }
    );
  }

  private listenToGetOneByPublicId(){
    this.getOneByPublicIdSub = this.conversationService.getOnePublicId.subscribe(
      conversationState => {
        if(conversationState.status === "OK" && conversationState.value){
          debugger;
          this.conversations.push(conversationState.value);
        }else{
          this.toastService.show("Error occured when fetching the conversation","DANGER");
        }
      }
    )
  }

  private listenToConversationCreated(){
    this.createSub = this.conversationService.create.subscribe(
      newConversationState => {
        if(newConversationState.status === "OK" && newConversationState.value){
          this.conversations.push(newConversationState.value);

          this.conversationService.handleNavigateToConversation(newConversationState.value)
        }else{
          this.toastService.show("Error occured when creating the conversation","DANGER");
        }
      }
    )
  }

  private listenToCreateNewOrLoadOldConversation(){
    this.createAndLoadConversationSub = this.conversationService.createNewOrLoadOldConversation.subscribe(
      userPublicId =>  {
        // defensive check
         if(this.connectedUser?.publicId === userPublicId){
          this.toastService.show("You cannot create a conversation with yourself","DANGER");
          return;
        }

        const existingConversation = this.conversations
        .find(conversation => conversation.members.findIndex(member => member.publicId === userPublicId) !== -1);
       
        if(existingConversation){
          this.conversationService.handleMessagesMarkedAsRead(existingConversation.publicId);
          this.conversationService.handleNavigateToConversation(existingConversation);

        }else{
          const newConversation: ConversationToCreate = {
            members: [userPublicId],
            name: "Default"
          }
          this.conversationService.handleCreate(newConversation);
        }
      }   
      
    )
  }

  private listenToSSEDeleteConversation(): void{
    this.deleteConversationSSESub= this.sseService.deleteConversationSSE.subscribe(conversationPublicId => {
      const indexToDelete = this.conversations.findIndex(
        conversation => conversation.publicId === conversationPublicId
      );

      this.conversations.splice(indexToDelete,1);
      this.toastService.show("Conversation deleted by the user","SUCCESS")
    });
  }

  private listenToSSENewMessage(): void{
    this.newMessageSSESub= this.sseService.receiveNewMessageSSE.subscribe(
      newMessage  => {
        debugger
        const indexConversationToUpdate = 
            this.conversations.findIndex(conversation => conversation.publicId === newMessage.conversationId);
        
        if(indexConversationToUpdate === -1){
          this.conversationService.handleGetOne(newMessage.conversationId);
          
        }else{
          // update current conversations
          const conversationToUpdate = this.conversations[indexConversationToUpdate];
          if(!conversationToUpdate.messages){
            conversationToUpdate.messages = new Array<Message>;
          }
          conversationToUpdate.messages.push(newMessage)

          const sender = this.messageService.extractSender(conversationToUpdate.members,newMessage.senderId!)
          if(this.oauth2Service.fetchUser().value?.publicId !== sender?.publicId){
            // only notify to receiver.
            this.toastService.show(`New message received from ${sender?.firstName} ${sender?.lastName}`,'SUCCESS');
          }
        }

        // sort the new conversations by lastMessage
        this.conversationService.sortConversationByLastMessage(this.conversations);
      } 
    )
  }

  private listenToSSEconversationViewed(){
    this.conversationViewedSSESub = this.sseService.conversationViewedSSE.subscribe(
      conversationViewedData => {
        debugger;
        //if(this.selectedConversation?.publicId === conversationViewedData.conversationPublicId) {
        const conversationUpdated = this.conversations.find(conversation => conversation.publicId === conversationViewedData.conversationPublicId);
        
        conversationViewedData.messageIdsViewed.forEach(messageIdUpdated => {
          if(conversationUpdated){
            const messageToUpdate = conversationUpdated.messages.find(message => message.publicId === messageIdUpdated) 
 
            if(messageToUpdate) {
              messageToUpdate.state = "READ";
            }
          }
         })
       //}
      }
    )
  }

}
