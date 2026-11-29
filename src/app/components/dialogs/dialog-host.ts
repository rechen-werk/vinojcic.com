import {Component, computed, inject, ChangeDetectionStrategy} from '@angular/core';
import {NgComponentOutlet} from '@angular/common';
import {DialogService} from './DialogService';
import {Dialog} from "./dialog/dialog";

@Component({
  selector: 'app-dialog-host',
  standalone: true,
  imports: [NgComponentOutlet, Dialog],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './dialog-host.html',
})
export class DialogHost {
  private readonly dialog = inject(DialogService);

  readonly state = this.dialog.state;

  readonly componentToRender = computed(() => {
    const content = this.state().content;
    return content?.kind === 'component' ? content.component : null;
  });

  readonly componentInputs = computed(() => {
    const content = this.state().content;
    return content?.kind === 'component' ? (content.inputs ?? {}) : {};
  });

  close(): void {
    this.dialog.close();
  }
}
