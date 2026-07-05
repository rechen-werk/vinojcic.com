import {Injectable, Type, signal} from '@angular/core';

export type DialogContent =
  | { kind: 'component'; component: Type<unknown>; inputs?: Record<string, unknown> }
  | { kind: 'template'; templateId: string };

export interface DialogState {
  open: boolean;
  title?: string;
  content?: DialogContent;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly _state = signal<DialogState>({ open: false });

  readonly state = this._state.asReadonly();

  openComponent(component: Type<unknown>, options?: { title?: string; inputs?: Record<string, unknown> }): void {
    this._state.set({
      open: true,
      title: options?.title,
      content: { kind: 'component', component, inputs: options?.inputs }
    });
  }

  close(): void {
    this._state.set({ open: false });
  }
}
