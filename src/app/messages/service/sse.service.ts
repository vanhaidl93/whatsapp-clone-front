import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { interval, Subject, Subscription } from 'rxjs';
import { Message } from '../../conversations/model/message.model';
import { EventSourcePolyfill } from 'event-source-polyfill';
import dayjs from 'dayjs';
import { ConversationViewedData} from './sse.modal';

@Injectable({
  providedIn: 'root'
})
export class SseService {
  accessToken?: string;
  
  private sseEndpoint =`${environment.API_URL}/sse/subscribe`;
  
  private eventSource?: EventSource;
  
  private retryConnectionSub?: Subscription

  private receiveNewMessageSSE$ = new Subject<Message>();
  receiveNewMessageSSE = this.receiveNewMessageSSE$.asObservable();
  
  private deleteConversationSSE$ = new Subject<string>();
  deleteConversationSSE = this.deleteConversationSSE$.asObservable();

  private conversationViewedSSE$ = new Subject<ConversationViewedData>()
  conversationViewedSSE = this.conversationViewedSSE$.asObservable();

  subscribe(accessToken: string): void{
    this.accessToken = accessToken;
    this.eventSource = new EventSourcePolyfill(this.sseEndpoint,{
      headers: {
        "Authorization": `Bearer ${this.accessToken}`
      },
      // waiting for event within 60s, otherwise throw error (retry connection later)  
      heartbeatTimeout: 60000, 
    });

    // open connection
    this.eventSource.onopen = (event) => {
      console.log("Connection SSE to server OK", event);
      
      if(this.retryConnectionSub){
        this.retryConnectionSub.unsubscribe();
      }
    }

    // listen error and retry connection regularly after 10s.
    this.eventSource.onerror = (error) => {
      console.error("EventSource failed:", error);

      if(!this.retryConnectionSub){
        console.log("Connection SSE lost, let's retry to connect");

        this.retryConnectionToSSEServer();
      }
    }

    this.eventSource.addEventListener('delete-conversation',event => {
      this.deleteConversationSSE$.next(JSON.parse(event.data));
    })

    this.eventSource.addEventListener('view-messages',event => {
      this.conversationViewedSSE$.next(JSON.parse(event.data));
    })

    // fallback plan handle event name if it doesn't satisfy 'delete-conversation' or 'view-messages' name.  
    this.eventSource.onmessage =  (event => {
      // a defensive checking to initial server sent event '{Starting connection...}'
      if(event.data.indexOf("{") !== -1){
        const message: Message = JSON.parse(event.data);
        message.sendDate = dayjs(message.sendDate);
        
        this.receiveNewMessageSSE$.next(message);
      }
    })
  }

  private retryConnectionToSSEServer() { 
    this.retryConnectionSub= interval(10000).subscribe(() => {
      this.subscribe(this.accessToken!);
    })
  }







}














