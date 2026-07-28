import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Character } from '../../../../shared/models';
import { PolygonCanvasComponent } from '../../polygon/polygon-canvas.component';

@Component({
  selector: 'sp-character-dialog',
  imports: [MatDialogModule, MatButtonModule, PolygonCanvasComponent],
  templateUrl: './character-dialog.component.html',
  styleUrls: ['./character-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterDialogComponent {
  readonly data = inject<Character>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<CharacterDialogComponent>);

  close(): void {
    this.dialogRef.close();
  }
}
