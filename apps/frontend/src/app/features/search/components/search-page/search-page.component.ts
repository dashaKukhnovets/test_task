import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SearchBarComponent } from '../search-bar/search-bar.component';
import { ResultsListComponent } from '../results-list/results-list.component';

@Component({
  selector: 'sp-search-page',
  imports: [SearchBarComponent, ResultsListComponent],
  templateUrl: './search-page.component.html',
  styleUrls: ['./search-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchPageComponent {}
