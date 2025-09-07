import { Component, inject, OnDestroy, OnInit, output } from '@angular/core';
import { Conversation } from '../../conversations/model/conversation.model';
import { ConversationService } from '../../conversations/conversation.service';
import { MessageService } from '../service/message.service';
import { Subscription } from 'rxjs';
import { Message, MessageType } from '../../conversations/model/message.model';

import { FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import {ClickOutside} from "ngxtension/click-outside";

import {EmojiData} from "@ctrl/ngx-emoji-mart/ngx-emoji";
import {PickerComponent} from "@ctrl/ngx-emoji-mart";
import { MediaComponent } from "./media/media.component";

@Component({
  selector: 'app-send',
  standalone: true,
  imports: [FaIconComponent, FormsModule, ClickOutside, PickerComponent, MediaComponent],
  templateUrl: './send.component.html',
  styleUrl: './send.component.scss'
})
export class SendComponent implements OnInit, OnDestroy {

  conversationService = inject(ConversationService);
  messageService = inject(MessageService);

  message:string ="";
  conversation?: Conversation;
  showEmojis: boolean = false;
  showMedia: boolean = false;

  private navigateToConversationSub?: Subscription;
  private sendSub?: Subscription;
  
  ngOnInit(): void {
    this.listenToNavigateConversation();
  }

  ngOnDestroy(): void {
    if(this.sendSub){
      this.sendSub.unsubscribe();
    }

    if(this.navigateToConversationSub){
      this.navigateToConversationSub.unsubscribe();
    }
  }

  closePanel(){
    this.showEmojis = false;
    this.showMedia = false;
  }

  onClickEmojis(){
    this.showEmojis = !this.showEmojis;
    this.showMedia = false;
  }

  onClickMedia(){
    this.showMedia = !this.showMedia;
    this.showEmojis = false;
  }

  onEnter(){
    this.sendMessage(this.message);
  }

  onSelectEmojis(emojiSelected: any){
    const emoji: EmojiData = emojiSelected.emoji;
    this.message +=emoji.native;
  }

  sendMessage(message: string):void{
    if(message !== ""){
      const newMessage: Message = {
        conversationId: this.conversation?.publicId!,
        textContent: message,
        type: "TEXT"
      }

      this.messageService.handleSend(newMessage); 
      this.message ="";
    }
  }

  sendMediaMessage(file: File):void{
    let type: MessageType;
    /* file.type --> MIME type:  
        image/png image/jpeg image/svg+xml
        video/mp4
        audio/mpeg
        application/pdf
    */
    if(file.type.indexOf("audio/") !==-1){
      type = 'AUDIO';

    }else if(file.type.indexOf("video/") !==-1){
      type = "VIDEO";

    }else{
      type = "PICTURE"
    }
    
    const newMediaMessage: Message = {
      conversationId: this.conversation?.publicId!,
      textContent: "Attachment",
      type: type,
      mediaContent: file,
      mimeType: file.type
    }
    this.messageService.handleSend(newMediaMessage);
  }

  private listenToNavigateConversation(){
    this.conversationService.navigateToConversation.subscribe(
      conversation => {this.conversation = conversation},
    )
  }
  
}
