import { Component, inject, OnInit } from '@angular/core';
import { ConnectedUser } from '../../shared/model/user.model';
import { ConversationService } from '../../conversations/conversation.service';
import { SseService } from '../../messages/service/sse.service';
import { Oauth2AuthService } from '../../auth/oauth2-auth.service';
import { ToastService } from '../../shared/toast/toast.service';
import { Conversation } from '../../conversations/model/conversation.model';
import { filter, interval, Subscription } from 'rxjs';
import dayjs from 'dayjs';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { NgbDropdown,NgbDropdownToggle, NgbDropdownMenu, NgbDropdownItem } from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [FaIconComponent, NgbDropdown, NgbDropdownToggle, NgbDropdownMenu, NgbDropdownItem],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {

  conversationService = inject(ConversationService);
  sseService = inject(SseService);
  oauth2Service = inject(Oauth2AuthService);
  toastService = inject(ToastService);

  userSelected?: ConnectedUser; // the user who is in conversation with the connected user.
  private conversation?: Conversation;
  
  lastSeenSub?: Subscription;

  constructor(){}

  ngOnInit(): void {
    this.listenToNavigateToConversation();
    this.listenToLastSeen();
    this.listenToDeleteConversation();
  }

  computeLastSeen(): string {
    if(this.userSelected && this.userSelected.lastSeen){
      const secondDiff = dayjs().diff(this.userSelected.lastSeen)/1000; // diff now, dayjs() with lastSeen.
      if(secondDiff < 10){
        return "Connected";
      }else{
        return `last seen ${this.userSelected.lastSeen.fromNow()}`;
      }
    }else{
      return " ";
    }
  }

  private listenToLastSeen(): void{
    this.oauth2Service.lastSeen.subscribe(
      stateLastSeen => {
        if(stateLastSeen.status === 'OK'){
          this.userSelected!.lastSeen = stateLastSeen.value;
        }else{
          this.toastService.show("Error occured while fetching the presence of the user","DANGER");
        }
      }
    )
  }

  private listenToNavigateToConversation():void{
    this.conversationService.navigateToConversation.subscribe(
      conversation => {
        this.conversation = conversation;
        this.userSelected = this.conversationService.getReceiverMember(conversation);

        // poll the lastSeen of userSelected
        this.pollUserPresence();
      }
    )
  }

  private listenToDeleteConversation(): void{
    this.sseService.deleteConversationSSE.pipe(
      filter((conversationPublicId: string) => conversationPublicId === this.conversation?.publicId )
    ).subscribe(
      () => {
        this.userSelected = undefined;
        this.unsubscribeLastSeen();
      }
    )
  }

  private pollUserPresence(): void{
    // unsubscribe stale lastSeenSub
    this.unsubscribeLastSeen(); 

    // new lastSeenSub
    this.lastSeenSub = interval(5000).subscribe(() => {
      this.oauth2Service.handleLastSeen(this.userSelected!.publicId!)
    })
  }

  private unsubscribeLastSeen(): void{
    if(this.lastSeenSub){
      this.lastSeenSub.unsubscribe();
    }
  }

}
