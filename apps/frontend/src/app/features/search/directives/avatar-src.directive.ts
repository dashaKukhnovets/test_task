import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { characterImageUrl } from '../../../shared/utils';

@Directive({
  selector: 'img[spAvatarSrc]',
})
export class AvatarSrcDirective {
  private readonly img = inject(ElementRef<HTMLImageElement>).nativeElement;

  readonly spAvatarSrc = input.required<string | null | undefined>();

  constructor() {
    effect(() => {
      const url = characterImageUrl(this.spAvatarSrc());
      if (url) {
        this.img.src = url;
      } else {
        this.img.removeAttribute('src');
      }
    });
  }
}
