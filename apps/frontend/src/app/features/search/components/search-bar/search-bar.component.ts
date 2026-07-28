import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  startWith,
  switchMap,
} from 'rxjs';
import { searchCharacters } from '../../state/search.actions';
import { selectQuerySuggestions } from '../../state/search.selectors';
import { DEBOUNCE_MS, MIN_QUERY_LENGTH } from '../../../../shared/models';

@Component({
  selector: 'sp-search-bar',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatIconModule,
  ],
  templateUrl: './search-bar.component.html',
  styleUrls: ['./search-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBarComponent implements OnInit {
  private readonly store = inject(Store);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly suggestions = toSignal(
    this.searchControl.valueChanges.pipe(
      startWith(''),
      map((q) => q.trim()),
      switchMap((input) => this.store.select(selectQuerySuggestions(input))),
    ),
    { initialValue: [] },
  );

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(DEBOUNCE_MS),
        distinctUntilChanged(),
        filter(
          (q) =>
            q.trim().length === 0 || q.trim().length >= MIN_QUERY_LENGTH,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => {
        if (query.trim()) {
          this.store.dispatch(searchCharacters({ query: query.trim() }));
        }
      });
  }

  onSuggestionSelected(value: string): void {
    this.searchControl.setValue(value, { emitEvent: true });
  }
}
