import { Component, EventEmitter, input, Output, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

@Component({
  selector: 'app-conversation-selector',
  standalone: true,
  imports: [FaIconComponent],
  templateUrl: './conversation-selector.component.html',
  styleUrl: './conversation-selector.component.scss'
})
export class ConversationSelectorComponent {

  title = input.required<string>();
  subtitle = input.required<string>();
  pictureUrl = input.required<string>();

  select = output<void>();
 
  onClick(){
    this.select.emit();
  }

}
