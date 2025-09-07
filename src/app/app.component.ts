import { Component, inject, OnInit } from '@angular/core';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import {
  FaIconLibrary,
  FaIconComponent,
} from '@fortawesome/angular-fontawesome';
import { fontAwesomeIcons } from './shared/font-awesome-icons';
import { Oauth2AuthService } from './auth/oauth2-auth.service';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { ToastService } from './shared/toast/toast.service';
import { NgbToast } from '@ng-bootstrap/ng-bootstrap';

import dayjs from 'dayjs';
import relativeTime from "dayjs/plugin/relativeTime";
import { ConversationsComponent } from "./conversations/conversations.component";
import { HeaderComponent } from "./layout/header/header.component";
import { SendComponent } from "./messages/send/send.component";
import { MessagesComponent } from "./messages/messages.component";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgbAccordionModule, NavbarComponent, NgbToast, ConversationsComponent, HeaderComponent, SendComponent, MessagesComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  title = 'whatsapp-clone-front';

  private faIconLibrary = inject(FaIconLibrary);
  private oauth2Service = inject(Oauth2AuthService); // initFetchUserCaching
  toastService = inject(ToastService);

  ngOnInit(): void {
    this.initFontAwesome();
    this.initAuthentication();
    this.configDayJs();
  }

  private configDayJs(){
    dayjs.extend(relativeTime);
  }

  private initAuthentication() {
    this.oauth2Service.initAuthentication();
  }

  private initFontAwesome() {
    this.faIconLibrary.addIcons(...fontAwesomeIcons);
  }
}
