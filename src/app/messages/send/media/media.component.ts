import { Component, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

@Component({
  selector: 'app-media',
  standalone: true,
  imports: [FaIconComponent],
  templateUrl: './media.component.html',
  styleUrl: './media.component.scss'
})
export class MediaComponent {

  onUpload = output<File>();

  onUploadFile(target: EventTarget | null): void{
    const file = this.extractFileFromTarget(target);
    if(file){
      this.onUpload.emit(file);
    }
  }

  private extractFileFromTarget(target: EventTarget | null): File | null{
    const htmlInputTarget = target as HTMLInputElement;

    if(target === null || htmlInputTarget.files === null){
      return null;
    }
    return htmlInputTarget.files[0]; // accept only one file.
  }

}
