import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Character } from '../../../../shared/models';
import {
  closeCharacterDialog,
  loadMoreCharacters,
  retrySearch,
} from '../../state/search.actions';
import {
  selectCurrentQuery,
  selectCurrentResults,
  selectError,
  selectHasMore,
  selectLoading,
  selectLoadingMore,
  selectTotal,
} from '../../state/search.selectors';
import { AvatarSrcDirective } from '../../directives/avatar-src.directive';
import { CharacterDialogComponent } from '../character-dialog/character-dialog.component';

@Component({
  selector: 'sp-results-list',
  imports: [
    ScrollingModule,
    MatProgressBarModule,
    MatButtonModule,
    AvatarSrcDirective,
  ],
  templateUrl: './results-list.component.html',
  styleUrls: ['./results-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultsListComponent {
  private readonly store = inject(Store);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = this.store.selectSignal(selectLoading);
  readonly loadingMore = this.store.selectSignal(selectLoadingMore);
  readonly error = this.store.selectSignal(selectError);
  readonly results = this.store.selectSignal(selectCurrentResults);
  readonly currentQuery = this.store.selectSignal(selectCurrentQuery);
  readonly total = this.store.selectSignal(selectTotal);
  readonly hasMore = this.store.selectSignal(selectHasMore);

  readonly trackById = (_: number, item: Character): number => item.id;

  onScroll(index: number): void {
    const total = this.results().length;
    if (
      index >= total - 10 &&
      this.hasMore() &&
      !this.loadingMore() &&
      !this.loading()
    ) {
      this.store.dispatch(loadMoreCharacters());
    }
  }

  openDialog(character: Character): void {
    this.dialog
      .open(CharacterDialogComponent, {
        data: character,
        width: '720px',
        maxWidth: '95vw',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.store.dispatch(closeCharacterDialog()));
  }

  retry(): void {
    this.store.dispatch(retrySearch());
  }
}
