import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent implements OnInit {
  scrolled = false;
  visible = false;

  ngOnInit() {
    requestAnimationFrame(() => (this.visible = true));
  }

  @HostListener('scroll', ['$event'])
  onScroll(event: Event) {
    const el = event.target as HTMLElement;
    this.scrolled = el.scrollTop > 12;
  }
}
