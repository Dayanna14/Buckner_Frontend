import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-menumensualcomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './menumensualcomponent.html',
  styleUrl: './menumensualcomponent.css',
})
export class Menumensualcomponent {}
