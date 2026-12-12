import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-productocomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './productocomponent.html',
  styleUrl: './productocomponent.css',
})
export class Productocomponent {}
