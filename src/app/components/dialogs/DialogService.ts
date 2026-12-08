import { Dialog as CdkDialog } from '@angular/cdk/dialog';
import { Injectable, Type, inject } from '@angular/core';
import { Dialog, DialogContent } from './dialog/dialog';

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialog = inject(CdkDialog);

  openComponent(component: Type<unknown>, options: { title: string; trigger: HTMLElement }): void {
    const id = 'app-dialog';
    const titleId = `${id}-title`;
    this.dialog.getDialogById(id)?.close();
    this.dialog.open<void, DialogContent>(Dialog, {
      id,
      data: { component, title: options.title, titleId },
      ariaLabelledBy: titleId,
      ariaModal: true,
      restoreFocus: options.trigger,
      width: '720px',
      maxWidth: 'calc(100vw - 32px)',
    });
  }
}
