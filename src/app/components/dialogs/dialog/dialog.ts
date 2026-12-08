import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Type, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export interface DialogContent {
  component: Type<unknown>;
  title: string;
  titleId: string;
}

@Component({
  selector: 'app-dialog',
  imports: [CdkDrag, CdkDragHandle, NgComponentOutlet, TranslatePipe],
  templateUrl: './dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './dialog.scss',
})
export class Dialog {
  protected readonly content = inject<DialogContent>(DIALOG_DATA);
  protected readonly dialogRef = inject(DialogRef);
}
