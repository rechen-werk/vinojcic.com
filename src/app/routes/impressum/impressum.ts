import { Component, ChangeDetectionStrategy } from '@angular/core';
import {TranslatePipe} from "@ngx-translate/core";

@Component({
  selector: 'app-impressum',
  imports: [
    TranslatePipe
  ],
  templateUrl: './impressum.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './impressum.scss',
})
export class Impressum {}
