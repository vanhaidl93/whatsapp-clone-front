import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { UserSearchService } from '../user-search.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '../../../shared/toast/toast.service';
import { BaseUser } from '../../../shared/model/user.model';
import { Pagination } from '../../../shared/model/request.model';
import { Subscription } from 'rxjs';
import { SearchQuery } from '../user-search.model';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { FormsModule, NgModel } from '@angular/forms';
import { ConversationSelectorComponent } from './conversation-selector/conversation-selector.component';
import { ConversationService } from '../../../conversations/conversation.service';


@Component({
  selector: 'app-new-conversation',
  standalone: true,
  imports: [FaIconComponent, FormsModule, ConversationSelectorComponent],
  templateUrl: './new-conversation.component.html',
  styleUrl: './new-conversation.component.scss'
})
export class NewConversationComponent implements OnInit, OnDestroy {

  searchService =inject(UserSearchService);
  toastService = inject(ToastService);
  activateOffCanvas = inject(NgbActiveOffcanvas);
  conversationService = inject(ConversationService);

  userResults = new Array<BaseUser>;
  query= "";
  searchPage:Pagination ={
    page: 0,
    size: 20,
    sort: ["firstName","ASC"]
  }
  loadingSearch = true;
  searchSubscription?: Subscription;

  ngOnDestroy(): void {
    if(this.searchSubscription){
      this.searchSubscription.unsubscribe();
    }
  }

  ngOnInit(): void {
    this.initSearchResultListener()
  }

  onQueryChange(newQuery: string):void{
    this.loadingSearch = true;
    
    const searchQuery: SearchQuery = {
      query: newQuery,
      page: this.searchPage,
    }
    this.searchService.search(searchQuery);
  }

  initSearchResultListener(): void{
    this.searchSubscription = this.searchService.searchResult.subscribe(
      usersState => { 
        if(usersState.status === "OK" && usersState.value){
          this.userResults = usersState.value;
          this.toastService.show("Hello toast","SUCCESS");

        }else if(usersState.status ==="ERROR"){
          this.toastService.show("Error occured when fetching search result, please try to again", "DANGER")
        }

        this.loadingSearch = false;
      }
    );

    // init phase, load all users. (LIKE %%)
    const searchQuery: SearchQuery ={
      query:"",
      page:this.searchPage
    }
    this.searchService.search(searchQuery); 
  }

  onCloseNav(){
    this.activateOffCanvas.close()
  }

  handleConversationSelector(userPublicId: string): void{
    this.conversationService.handleCreateNewOrLoadExistingConversation(userPublicId)
    this.activateOffCanvas.close();
  }
}
