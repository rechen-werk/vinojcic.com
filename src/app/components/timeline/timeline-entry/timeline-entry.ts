import {Component, Input, ChangeDetectionStrategy} from '@angular/core';
import {TimeEntry} from "../../../../model/TimeEntry";
import {TranslatePipe} from "@ngx-translate/core";

@Component({
  selector: 'timeline-entry',
  imports: [
    TranslatePipe
  ],
  templateUrl: './timeline-entry.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './timeline-entry.scss',
})
export class TimelineEntry {
    @Input() entry!: TimeEntry;
}
